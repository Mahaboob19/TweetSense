import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Info } from "lucide-react";
import toast from "react-hot-toast";

import DashboardShell from "../../dashboard/components/DashboardShell";
import BusinessHeaderControls from "../components/BusinessHeaderControls";
import DailySentimentTrendChart from "../components/DailySentimentTrendChart";
import { getBrandAnalysis } from "../../../services/businessService";

const SENTIMENT_FILTERS = ["all", "POSITIVE", "NEGATIVE", "NEUTRAL", "MIXED"];

const SENTIMENT_BADGE = {
  POSITIVE: "border-teal-200 bg-teal-50 text-teal-700",
  NEGATIVE: "border-rose-200 bg-rose-50 text-rose-700",
  MIXED: "border-amber-200 bg-amber-50 text-amber-700",
  NEUTRAL: "border-blue-200 bg-blue-50 text-blue-700",
};

export default function BrandAnalysisPage({ user }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [brand, setBrand] = useState(user?.company_name || "");
  const [period, setPeriod] = useState("7d");
  const [sentimentFilter, setSentimentFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const loadData = async ({
    targetBrand = brand,
    targetPeriod = period,
    targetSentiment = sentimentFilter,
    targetSearch = searchQuery,
  } = {}) => {
    setLoading(true);
    try {
      const res = await getBrandAnalysis({
        brand: targetBrand || undefined,
        period: targetPeriod,
        sentiment: targetSentiment,
        search: targetSearch,
      });
      setData(res);
      if (res?.selected_brand && !targetBrand) {
        setBrand(res.selected_brand);
      }
    } catch {
      toast.error("Unable to load brand analysis.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getBrandAnalysis({
          brand: user?.company_name || undefined,
          period: "7d",
          sentiment: "all",
        });
        if (active) {
          setData(res);
          if (res?.selected_brand) setBrand(res.selected_brand);
        }
      } catch {
        if (active) toast.error("Unable to load brand analysis.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.company_name]);

  const sentimentDist = data?.sentiment_distribution || [
    { label: "Positive", value: 0, color: "#10b981" },
    { label: "Negative", value: 0, color: "#f43f5e" },
    { label: "Neutral", value: 0, color: "#818cf8" },
    { label: "Mixed", value: 0, color: "#f59e0b" },
  ];
  const totalPct = sentimentDist.reduce((sum, item) => sum + item.value, 0);
  const posPct = sentimentDist.find((item) => item.label === "Positive")?.value ?? 0;

  let currentAngle = 0;
  const donutGradient = sentimentDist
    .filter((item) => item.value > 0)
    .map((item) => {
      const start = currentAngle;
      currentAngle += (item.value / Math.max(totalPct, 1)) * 360;
      return `${item.color} ${start}deg ${currentAngle}deg`;
    })
    .join(", ");

  const health = data?.health_score || {
    score: 0,
    status: "No Data",
    positive_gain: 0,
    negative_penalty: 0,
    volume_trend: 0,
  };
  const complaints = data?.complaint_distribution || [];
  const records = data?.records || [];
  const srcCounts = data?.source_counts || { demo_dataset: 0, csv_upload: 0, manual_input: 0 };

  return (
    <DashboardShell
      activeItem="Brand Analysis"
      user={user}
      searchValue={searchQuery}
      onSearchSubmit={(q) => {
        setSearchQuery(q);
        loadData({ targetSearch: q });
      }}
    >
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {data?.selected_brand || brand || "Brand"} · Brand Analysis
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Period: {data?.period_label || "Last 7 Days"} · {data?.total_records ?? 0} analyzed records
              {" "}(Tweets: {data?.tweets_count ?? 0}, Comments/Reviews: {data?.comments_reviews_count ?? 0})
            </p>
          </div>

          <div className="flex flex-col items-start gap-2.5 lg:items-end">
            <BusinessHeaderControls
              brands={data?.brands || []}
              selectedBrand={data?.selected_brand || brand}
              onBrandChange={(b) => {
                setBrand(b);
                loadData({ targetBrand: b });
              }}
              period={period}
              onPeriodChange={(p) => {
                setPeriod(p);
                loadData({ targetPeriod: p });
              }}
            />
            <p className="text-xs font-medium text-slate-500">
              Demo: {srcCounts.demo_dataset} · CSV: {srcCounts.csv_upload} · Manual: {srcCounts.manual_input}
            </p>
          </div>
        </section>

        {/* Row 1: Average Sentiment Ratio & Daily Sentiment Volume */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Average Sentiment Ratio */}
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-5">
            <h2 className="text-base font-semibold text-slate-900">
              Average Sentiment Ratio
            </h2>

            <div className="mt-5 flex flex-col items-center justify-around gap-6 sm:flex-row">
              <div
                className="relative flex h-40 w-40 shrink-0 items-center justify-center rounded-full"
                style={{
                  background: totalPct > 0 ? `conic-gradient(${donutGradient})` : "#e2e8f0",
                }}
              >
                <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                  <span className="text-2xl font-bold text-slate-900">{posPct}%</span>
                  <span className="text-xs text-slate-500">Positive</span>
                </div>
              </div>

              <div className="w-full max-w-[200px] space-y-3">
                {sentimentDist.map((item) => (
                  <div key={item.label} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5 text-slate-600">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.label}
                    </div>
                    <span className="font-semibold text-slate-900">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
              <div>
                <span className="text-slate-500">Daily Avg Positive: </span>
                <span className="font-bold text-teal-700">
                  {data?.daily_avg_positive ?? 0}%
                </span>
              </div>
              <div>
                <span className="text-slate-500">Daily Avg Negative: </span>
                <span className="font-bold text-rose-600">
                  {data?.daily_avg_negative ?? 0}%
                </span>
              </div>
              <div>
                <span className="text-slate-500">Score Index: </span>
                <span className="font-bold text-slate-900">{data?.score_index ?? 0}</span>
              </div>
              <div>
                <span className="text-slate-500">Daily Avg Mentions: </span>
                <span className="font-bold text-slate-900">
                  {data?.daily_avg_mentions ?? 0}
                </span>
              </div>
            </div>
          </article>

          {/* Daily Sentiment & Mention Volume */}
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Daily Sentiment & Mention Volume
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                Pos Δ:{" "}
                <span className="text-teal-700">
                  {(data?.pos_delta_pp ?? 0) >= 0
                    ? `+${data?.pos_delta_pp ?? 0} pp`
                    : `${data?.pos_delta_pp ?? 0} pp`}
                </span>{" "}
                ({(data?.pos_rel_pct ?? 0) >= 0 ? `+${data?.pos_rel_pct ?? 0}%` : `${data?.pos_rel_pct ?? 0}%`} rel)
              </span>
            </div>

            {loading ? (
              <div className="h-52 animate-pulse rounded-xl bg-slate-100" />
            ) : (
              <DailySentimentTrendChart series={data?.daily_series || []} />
            )}
          </article>
        </section>

        {/* Row 2: Brand Health Score & Common Complaint Distribution */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Brand Health Score */}
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Info size={17} className="text-blue-700" />
                Brand Health Score ({health.score}/100)
              </h2>
              <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-xs font-semibold text-blue-700">
                {health.status}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Positive Gain</p>
                <p className="mt-1.5 text-xl font-bold text-teal-700">
                  +{health.positive_gain}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Negative Penalty</p>
                <p className="mt-1.5 text-xl font-bold text-rose-600">
                  {health.negative_penalty}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Volume & Trend</p>
                <p className="mt-1.5 text-xl font-bold text-blue-700">
                  {health.volume_trend >= 0 ? `+${health.volume_trend}` : health.volume_trend}
                </p>
              </div>
            </div>
          </article>

          {/* Common Complaint Distribution */}
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-6">
            <h2 className="text-base font-semibold text-slate-900">
              Common Complaint Distribution
            </h2>

            {complaints.length === 0 ? (
              <p className="mt-6 text-sm text-slate-500">
                No negative or mixed complaints recorded in this period.
              </p>
            ) : (
              <div className="mt-4 space-y-3.5">
                {complaints.map((item) => (
                  <div key={item.topic}>
                    <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-700">{item.topic}</span>
                      <span className="font-semibold text-rose-600">
                        {item.count} ({item.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-all"
                        style={{ width: `${Math.max(8, item.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>
        </section>

        {/* Row 3: Analyzed Tweets & Comments */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-base font-semibold text-slate-900">
              Analyzed Tweets & Comments ({records.length})
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {SENTIMENT_FILTERS.map((f) => {
                const active = sentimentFilter === f;
                const label = f === "all" ? "All" : f.charAt(0) + f.slice(1).toLowerCase();
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setSentimentFilter(f);
                      loadData({ targetSentiment: f });
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-blue-700 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {records.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
              No analyzed records match this filter. Import records in Data Sources or Analyze Content.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {records.map((rec) => (
                <article
                  key={rec.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4 transition hover:border-blue-200 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-slate-500">
                      {rec.author} · {rec.record_type} · {rec.source_type} · {rec.date}
                    </p>
                    <p className="text-sm font-medium text-slate-900">{rec.content}</p>
                    <p className="text-xs text-slate-500">
                      Topics: {(rec.topics || []).join(", ")}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className={`rounded-full border px-3 py-1 text-[11px] font-bold ${
                        SENTIMENT_BADGE[rec.sentiment] || SENTIMENT_BADGE.NEUTRAL
                      }`}
                    >
                      {rec.sentiment}
                    </span>

                    <button
                      type="button"
                      onClick={() => navigate(`/opinion-xray?recordId=${rec.id}`)}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                    >
                      X-Ray →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} TweetSense. AI Social Intelligence.
        </footer>
      </main>
    </DashboardShell>
  );
}

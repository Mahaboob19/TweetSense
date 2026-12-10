import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, TrendingUp } from "lucide-react";
import toast from "react-hot-toast";

import DashboardShell from "../../dashboard/components/DashboardShell";
import EmotionIntelligence from "../../dashboard/components/EmotionIntelligence";
import BusinessHeaderControls from "../components/BusinessHeaderControls";
import { getTrendsInsights } from "../../../services/businessService";

const SENTIMENT_FILTERS = ["all", "POSITIVE", "NEGATIVE", "NEUTRAL", "MIXED"];

const SENTIMENT_BADGE = {
  POSITIVE: "border-teal-200 bg-teal-50 text-teal-700",
  NEGATIVE: "border-rose-200 bg-rose-50 text-rose-700",
  MIXED: "border-amber-200 bg-amber-50 text-amber-700",
  NEUTRAL: "border-blue-200 bg-blue-50 text-blue-700",
};

const RISK_STYLES = {
  "Low Risk": "text-teal-700",
  "Moderate Risk": "text-amber-700",
  "High Risk": "text-rose-600",
  "Critical Risk": "text-rose-700",
};

export default function TrendsInsightsPage({ user }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [brand, setBrand] = useState(user?.company_name || "");
  const [period, setPeriod] = useState("7d");
  const [sentimentFilter, setSentimentFilter] = useState("all");
  const [selectedTopic, setSelectedTopic] = useState("");

  const loadTrends = async ({
    targetBrand = brand,
    targetPeriod = period,
    targetSentiment = sentimentFilter,
    targetTopic = selectedTopic,
  } = {}) => {
    setLoading(true);
    try {
      const res = await getTrendsInsights({
        brand: targetBrand || undefined,
        period: targetPeriod,
        sentiment: targetSentiment,
        topic: targetTopic,
      });
      setData(res);
      if (res?.selected_brand && !targetBrand) {
        setBrand(res.selected_brand);
      }
    } catch {
      toast.error("Unable to load trends and insights.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getTrendsInsights({
          brand: user?.company_name || undefined,
          period: "7d",
        });
        if (active) {
          setData(res);
          if (res?.selected_brand) setBrand(res.selected_brand);
        }
      } catch {
        if (active) toast.error("Unable to load trends and insights.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.company_name]);

  const topTopics = data?.top_topics || [];
  const risk = data?.risk_monitor || {
    level: "Low Risk",
    description: "No major reputation threats detected.",
    recommended_action: "Maintain current monitoring cadence.",
  };
  const records = data?.records || [];
  const srcCounts = data?.source_counts || { demo_dataset: 0, csv_upload: 0, manual_input: 0 };

  return (
    <DashboardShell activeItem="Trends & Insights" user={user}>
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              <TrendingUp size={26} className="text-blue-700" />
              Trends & Insights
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
                loadTrends({ targetBrand: b });
              }}
              period={period}
              onPeriodChange={(p) => {
                setPeriod(p);
                loadTrends({ targetPeriod: p });
              }}
            />
            <p className="text-xs font-medium text-slate-500">
              Demo: {srcCounts.demo_dataset} · CSV: {srcCounts.csv_upload} · Manual: {srcCounts.manual_input}
            </p>
          </div>
        </section>

        {/* Top Grid: Top 10 Trending Topics + Emotion Intelligence + Reputation Risk Monitor */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Top 10 Trending Topics */}
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-7">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Top 10 Trending Topics
              </h2>
              {selectedTopic && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTopic("");
                    loadTrends({ targetTopic: "" });
                  }}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Clear topic filter: {selectedTopic}
                </button>
              )}
            </div>

            {loading ? (
              <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
            ) : topTopics.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                No trending topics extracted yet for this brand and period.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {topTopics.map((item) => {
                  const isSelected = selectedTopic === item.topic;
                  return (
                    <button
                      key={item.topic}
                      type="button"
                      onClick={() => {
                        const nextTopic = isSelected ? "" : item.topic;
                        setSelectedTopic(nextTopic);
                        loadTrends({ targetTopic: nextTopic });
                      }}
                      className={`flex w-full items-center justify-between gap-3 px-2.5 py-3 text-left text-xs transition sm:text-sm ${
                        isSelected ? "rounded-xl bg-blue-50" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="w-6 shrink-0 font-bold text-slate-400">
                          #{item.rank}
                        </span>
                        <span className="truncate font-semibold text-slate-900">
                          {item.topic}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-4 text-xs">
                        <span className="text-slate-500">
                          {item.count} ({item.share_pct}%)
                        </span>
                        <span className="font-semibold text-teal-700">
                          {item.positive_pct}% pos
                        </span>
                        <span className="font-semibold text-blue-700">
                          {item.trend_delta_pct >= 0
                            ? `+${item.trend_delta_pct}%`
                            : `${item.trend_delta_pct}%`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </article>

          {/* Right Column: Emotion Intelligence & Reputation Risk Monitor */}
          <div className="space-y-5 xl:col-span-5">
            <EmotionIntelligence data={data?.emotion_distribution} />

            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <ShieldCheck
                  size={20}
                  className={RISK_STYLES[risk.level] || "text-teal-700"}
                />
                <span>
                  Reputation Risk Monitor:{" "}
                  <span className={RISK_STYLES[risk.level] || "text-teal-700"}>
                    {risk.level}
                  </span>
                </span>
              </h2>

              <p className="mt-2.5 text-sm text-slate-600">{risk.description}</p>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-5 text-slate-700">
                <span className="font-bold text-slate-900">Recommended Action: </span>
                {risk.recommended_action}
              </div>
            </article>
          </div>
        </section>

        {/* Bottom: Analyzed Tweets & Comments */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-base font-semibold text-slate-900">
              Analyzed Tweets & Comments ({records.length})
              {selectedTopic ? ` · ${selectedTopic}` : ""}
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
                      loadTrends({ targetSentiment: f });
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
              No analyzed records found for this selection.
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

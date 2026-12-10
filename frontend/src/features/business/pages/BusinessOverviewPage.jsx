import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Info,
  MessageSquare,
  RefreshCw,
  Scale,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  TriangleAlert,
  Bell,
} from "lucide-react";
import toast from "react-hot-toast";

import DashboardShell from "../../dashboard/components/DashboardShell";
import SentimentOverview from "../../dashboard/components/SentimentOverview";
import EmotionIntelligence from "../../dashboard/components/EmotionIntelligence";
import BusinessHeaderControls from "../components/BusinessHeaderControls";
import Sparkline from "../components/Sparkline";
import XRayClauseHighlight from "../components/XRayClauseHighlight";
import {
  getBusinessOverview,
  loadDemoDataset,
  refreshBusinessInsights,
} from "../../../services/businessService";

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

const RISK_STYLES = {
  "Low Risk": {
    badge: "border-teal-200 bg-teal-50 text-teal-700",
    text: "text-teal-700",
    line: "#0d9488",
  },
  "Moderate Risk": {
    badge: "border-amber-200 bg-amber-50 text-amber-700",
    text: "text-amber-700",
    line: "#f59e0b",
  },
  "High Risk": {
    badge: "border-rose-200 bg-rose-50 text-rose-700",
    text: "text-rose-700",
    line: "#f43f5e",
  },
  "Critical Risk": {
    badge: "border-rose-200 bg-rose-50 text-rose-700",
    text: "text-rose-700",
    line: "#e11d48",
  },
};

const SENTIMENT_BADGE = {
  POSITIVE: "border-teal-200 bg-teal-50 text-teal-700",
  NEGATIVE: "border-rose-200 bg-rose-50 text-rose-700",
  MIXED: "border-amber-200 bg-amber-50 text-amber-700",
  NEUTRAL: "border-blue-200 bg-blue-50 text-blue-700",
};

const BAR_COLORS = ["bg-blue-700", "bg-teal-500", "bg-indigo-500"];

export default function BusinessOverviewPage({ user }) {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [brand, setBrand] = useState(user?.company_name || "");
  const [period, setPeriod] = useState("7d");
  const [searchQuery, setSearchQuery] = useState("");
  const [xrayIndex, setXrayIndex] = useState(0);
  const [refreshingInsight, setRefreshingInsight] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);

  const loadOverview = async ({
    targetBrand = brand,
    targetPeriod = period,
    targetSearch = searchQuery,
  } = {}) => {
    setLoading(true);
    try {
      const data = await getBusinessOverview({
        brand: targetBrand || undefined,
        period: targetPeriod,
        search: targetSearch,
      });
      setOverview(data);
      if (data?.selected_brand && !targetBrand) {
        setBrand(data.selected_brand);
      }
      setXrayIndex(0);
    } catch {
      toast.error("Unable to load business overview.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getBusinessOverview({
          brand: user?.company_name || undefined,
          period: "7d",
        });
        if (active) {
          setOverview(data);
          if (data?.selected_brand) setBrand(data.selected_brand);
        }
      } catch {
        if (active) toast.error("Unable to load business overview.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.company_name]);

  const handleBrandChange = (nextBrand) => {
    setBrand(nextBrand);
    loadOverview({ targetBrand: nextBrand, targetPeriod: period, targetSearch: searchQuery });
  };

  const handlePeriodChange = (nextPeriod) => {
    setPeriod(nextPeriod);
    loadOverview({ targetBrand: brand, targetPeriod: nextPeriod, targetSearch: searchQuery });
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    loadOverview({ targetBrand: brand, targetPeriod: period, targetSearch: query });
  };

  const handleRefreshInsights = async () => {
    if (refreshingInsight) return;
    setRefreshingInsight(true);
    try {
      const res = await refreshBusinessInsights({
        brand: overview?.selected_brand || brand,
        period,
      });
      setOverview((prev) => (prev ? { ...prev, ai_insight_summary: res.summary } : prev));
      toast.success("AI insights refreshed from stored brand records.");
    } catch {
      toast.error("Unable to refresh AI insights.");
    } finally {
      setRefreshingInsight(false);
    }
  };

  const handleSeedDemo = async () => {
    if (seedingDemo) return;
    setSeedingDemo(true);
    try {
      const res = await loadDemoDataset();
      toast.success(res.message || "Sample brand mentions loaded.");
      await loadOverview({
        targetBrand: res.primary_brand || brand,
        targetPeriod: period,
        targetSearch: "",
      });
    } catch {
      toast.error("Unable to load sample brand dataset.");
    } finally {
      setSeedingDemo(false);
    }
  };

  const kpis = overview?.kpis || {};
  const xraySamples = overview?.xray_samples || [];
  const activeXray = xraySamples[xrayIndex] || null;
  const competitorPreview = overview?.competitor_preview || [];
  const risk = overview?.risk_monitor || {
    level: "Low Risk",
    summary: "No major reputation threats detected.",
    last_checked: "Just now",
    sparkline: [],
  };
  const riskStyle = RISK_STYLES[risk.level] || RISK_STYLES["Low Risk"];
  const firstName = user?.full_name?.split(" ")[0] || "User";

  return (
    <DashboardShell
      activeItem="Overview"
      user={user}
      searchValue={searchQuery}
      onSearchSubmit={handleSearch}
      unreadNotifications={overview?.unread_notifications}
    >
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {getGreeting()}, {firstName}!
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Here&apos;s what&apos;s happening with your brand today.
            </p>
          </div>

          <BusinessHeaderControls
            brands={overview?.brands || (brand ? [brand] : [])}
            selectedBrand={overview?.selected_brand || brand}
            onBrandChange={handleBrandChange}
            period={period}
            onPeriodChange={handlePeriodChange}
          />
        </section>

        {/* Empty Onboarding Banner */}
        {!loading && (kpis.total_mentions || 0) === 0 && (
          <section className="flex flex-col justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/80 p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                No stored brand records found yet for {overview?.selected_brand || "your brand"}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Load the curated demo dataset or import your own CSV / customer mentions in Data Sources.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleSeedDemo}
                disabled={seedingDemo}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"
              >
                <Sparkles size={15} />
                {seedingDemo ? "Loading..." : "Load Sample Brand Mentions"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/data-sources")}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Database size={15} />
                Open Data Sources
              </button>
            </div>
          </section>
        )}

        {/* 4 KPI Stat Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Brand Health Score */}
          <article className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm transition hover:shadow-md">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Activity size={21} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  Brand Health Score
                  <Info
                    size={13}
                    title="Weighted from positive sentiment, negative/mixed penalty, and mention volume"
                    className="text-slate-400"
                  />
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900">
                    {kpis.health_score ?? 0}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">/ 100</span>
                  {kpis.health_delta !== undefined && kpis.total_mentions > 0 && (
                    <span className="text-xs font-semibold text-teal-700">
                      {kpis.health_delta >= 0 ? `+${kpis.health_delta}` : kpis.health_delta}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <span className="text-xs text-slate-500">
                {kpis.health_status || "No Data"} · {overview?.period_label || "Last 7 Days"}
              </span>
              <Sparkline values={kpis.sparklines?.health || []} color="#1d4ed8" />
            </div>
          </article>

          {/* Total Mentions */}
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <MessageSquare size={21} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500">Total Mentions</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900">
                    {kpis.total_mentions ?? 0}
                  </span>
                  {kpis.total_mentions > 0 && (
                    <span className="text-xs font-semibold text-teal-700">
                      {kpis.mentions_delta >= 0 ? `+${kpis.mentions_delta}%` : `${kpis.mentions_delta}%`}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <span className="text-xs text-slate-500">
                {kpis.tweets_count ?? 0} tweets · {kpis.comments_count ?? 0} comments
              </span>
              <Sparkline values={kpis.sparklines?.mentions || []} color="#0ea5e9" />
            </div>
          </article>

          {/* Positive Sentiment */}
          <article className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm transition hover:shadow-md">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Smile size={21} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500">Positive Sentiment</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900">
                    {kpis.positive_pct ?? 0}%
                  </span>
                  {kpis.total_mentions > 0 && (
                    <span className="text-xs font-semibold text-teal-700">
                      {kpis.positive_delta_pp >= 0
                        ? `+${kpis.positive_delta_pp}pp`
                        : `${kpis.positive_delta_pp}pp`}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <span className="text-xs text-slate-500">
                {kpis.positive_count ?? 0} records · Rel:{" "}
                {kpis.positive_rel_pct >= 0
                  ? `+${kpis.positive_rel_pct}%`
                  : `${kpis.positive_rel_pct}%`}
              </span>
              <Sparkline values={kpis.sparklines?.positive || []} color="#10b981" />
            </div>
          </article>

          {/* Issues Detected */}
          <article className="rounded-2xl border border-rose-100 bg-white p-5 shadow-sm transition hover:shadow-md">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                <TriangleAlert size={21} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500">Issues Detected</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900">
                    {kpis.issues_detected ?? 0}
                  </span>
                  {kpis.issues_detected > 0 && (
                    <span className="text-xs font-semibold text-rose-600">
                      {kpis.issues_delta >= 0 ? `+${kpis.issues_delta}%` : `${kpis.issues_delta}%`}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <span className="text-xs text-slate-500">
                {kpis.negative_pct ?? 0}% negative · {kpis.mixed_pct ?? 0}% mixed
              </span>
              <Sparkline values={kpis.sparklines?.issues || []} color="#f43f5e" />
            </div>
          </article>
        </section>

        {/* Middle Row: Sentiment Overview + Emotion Intelligence + Trending Topics */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div className="xl:col-span-4">
            <SentimentOverview data={overview?.sentiment_distribution} />
          </div>

          <div className="xl:col-span-5">
            <EmotionIntelligence data={overview?.emotion_distribution} />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-3">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                Trending Topics
              </h3>
              <button
                type="button"
                onClick={() => navigate("/trends-insights")}
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                See all →
              </button>
            </div>

            {!overview?.trending_topics?.length ? (
              <p className="py-10 text-center text-xs text-slate-500">
                No topic trends yet. Import mentions to detect trending themes.
              </p>
            ) : (
              <div className="space-y-3">
                {overview.trending_topics.map((topic) => (
                  <button
                    key={topic.topic}
                    type="button"
                    onClick={() => navigate("/trends-insights")}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5 text-left text-xs transition hover:border-blue-200 hover:bg-blue-50/50"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="font-bold text-slate-400">{topic.rank}</span>
                      <span className="truncate font-semibold text-slate-800">
                        {topic.topic}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-semibold text-teal-700">
                        ↑ +{topic.trend_delta_pct}%
                      </span>
                      <span className="text-slate-400">#{topic.rank}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Lower Row: Opinion X-Ray + Competitor Comparison + Reputation Risk Monitor */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Opinion X-Ray Carousel */}
          <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                Opinion X-Ray
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous X-Ray record"
                  disabled={xraySamples.length <= 1}
                  onClick={() =>
                    setXrayIndex((prev) => (prev - 1 + xraySamples.length) % xraySamples.length)
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Next X-Ray record"
                  disabled={xraySamples.length <= 1}
                  onClick={() => setXrayIndex((prev) => (prev + 1) % xraySamples.length)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {activeXray ? (
              <div className="mt-4 space-y-4">
                <XRayClauseHighlight
                  clauses={activeXray.opinion_xray}
                  fallbackText={activeXray.content}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold ${
                      SENTIMENT_BADGE[activeXray.sentiment] || SENTIMENT_BADGE.NEUTRAL
                    }`}
                  >
                    {activeXray.sentiment} Sentiment
                  </span>

                  <button
                    type="button"
                    onClick={() => navigate(`/opinion-xray?recordId=${activeXray.id}`)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Inspect X-Ray
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No analyzed records yet. Open Opinion X-Ray to inspect clause-level sentiment.
              </div>
            )}
          </article>

          {/* Competitor Comparison Preview */}
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-4">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                Competitor Comparison
              </h3>
              <button
                type="button"
                onClick={() => navigate("/competitor-comparison")}
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                See details →
              </button>
            </div>

            {competitorPreview.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                Add competitor mentions to compare Brand Health Scores.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-3 items-end gap-4 pt-2">
                {competitorPreview.map((item, idx) => (
                  <div key={item.brand} className="flex flex-col items-center">
                    <span className="mb-2 text-xs font-bold text-slate-800">
                      {item.health_score}%
                    </span>
                    <div className="flex h-28 w-full items-end justify-center">
                      <div
                        className={`w-12 rounded-t-xl transition-all ${
                          BAR_COLORS[idx % BAR_COLORS.length]
                        }`}
                        style={{
                          height: `${Math.max(item.health_score > 0 ? 14 : 6, item.health_score)}%`,
                        }}
                      />
                    </div>
                    <p className="mt-2 truncate text-xs font-semibold text-slate-700">
                      {item.brand}
                    </p>
                    <div className="mt-1 h-4">
                      {item.is_leader && (
                        <Star size={13} className="fill-amber-400 text-amber-400" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </article>

          {/* Reputation Risk Monitor */}
          <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Reputation Risk Monitor
              </h3>

              <div className="mt-4 flex items-start gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${riskStyle.badge}`}
                >
                  <ShieldCheck size={22} />
                </div>

                <div>
                  <p className={`text-sm font-bold ${riskStyle.text}`}>{risk.level}</p>
                  <p className="mt-1 text-xs leading-5 text-slate-600">{risk.summary}</p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-end justify-between gap-2 border-t border-slate-100 pt-3">
              <span className="text-xs text-slate-500">
                Last checked: {risk.last_checked}
              </span>
              <Sparkline values={risk.sparkline || []} color={riskStyle.line} />
            </div>
          </article>
        </section>

        {/* Bottom Row: AI Insights & Quick Actions */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <article className="flex flex-col justify-between rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/50 p-5 shadow-sm sm:p-6 xl:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Sparkles size={18} className="text-blue-700" />
                AI Insights & Recommendations
              </h3>

              <div className="flex items-center gap-2">
                <span className="rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                  Powered by TweetSense AI
                </span>
                <button
                  type="button"
                  onClick={handleRefreshInsights}
                  disabled={refreshingInsight}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw size={13} className={refreshingInsight ? "animate-spin" : ""} />
                  Refresh Insights
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
              <p className="text-sm leading-6 text-slate-700">
                {overview?.ai_insight_summary ||
                  "Click Refresh Insights for tailored AI recommendations."}
              </p>
              <button
                type="button"
                onClick={() => navigate("/reports-ai")}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-800"
              >
                View Details
                <ArrowRight size={14} />
              </button>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-5">
            <h3 className="text-base font-semibold text-slate-900">Quick Actions</h3>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                {
                  label: "Download Report",
                  icon: Download,
                  path: "/reports-ai",
                },
                {
                  label: "Set Alert",
                  icon: Bell,
                  path: "/settings",
                },
                {
                  label: "Compare Brands",
                  icon: Scale,
                  path: "/competitor-comparison",
                },
                {
                  label: "Ask TweetSense",
                  icon: Sparkles,
                  path: "/ai-assistant",
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() => navigate(action.path)}
                    className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center transition hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700"
                  >
                    <Icon size={18} className="text-blue-700" />
                    <span className="text-xs font-semibold text-slate-700">
                      {action.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </article>
        </section>

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} TweetSense. AI Social Intelligence.
        </footer>
      </main>
    </DashboardShell>
  );
}

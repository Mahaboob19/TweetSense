import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

import DashboardShell from "../components/DashboardShell";
import StatCards from "../components/StatCards";
import QuickAnalysisCards from "../components/QuickAnalysisCards";
import SentimentOverview from "../components/SentimentOverview";
import EmotionIntelligence from "../components/EmotionIntelligence";
import RecentAnalyses from "../components/RecentAnalyses";
import PersonalInsights from "../components/PersonalInsights";
import BusinessOverviewPage from "../../business/pages/BusinessOverviewPage";
import { getDashboardOverview } from "../../../services/dashboardService";

export default function OverviewPage({ user }) {
  const isBusiness = user?.account_type === "business";
  if (isBusiness) {
    return <BusinessOverviewPage user={user} />;
  }

  return <PersonalOverviewPage user={user} />;
}

function PersonalOverviewPage({ user }) {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const isBusiness = false;

  const fetchOverview = async (query = "") => {
    try {
      const data = await getDashboardOverview(query);
      setOverview(data);
    } catch {
      toast.error("Unable to load dashboard analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getDashboardOverview("");
        if (active) setOverview(data);
      } catch {
        if (active) toast.error("Unable to load dashboard analytics.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickAction = (path) => {
    navigate(path);
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    fetchOverview(query);
  };

  return (
    <DashboardShell
      activeItem="Overview"
      user={user}
      searchValue={searchQuery}
      onSearchSubmit={handleSearch}
    >
      <main className="mx-auto max-w-[1600px] space-y-7 p-4 sm:p-5 md:p-8">
        {/* Welcome */}
        <section className="flex flex-col justify-between gap-5 rounded-2xl border border-blue-100 bg-gradient-to-r from-white via-blue-50 to-teal-50 p-6 shadow-sm md:flex-row md:items-center md:p-8">
          <div>
            <p className="text-sm font-semibold text-blue-700">
              {isBusiness
                ? `BUSINESS DASHBOARD${user?.company_name ? ` · ${user.company_name.toUpperCase()}` : ""}`
                : "PERSONAL DASHBOARD"}
            </p>

            <h1 className="mt-2 text-2xl font-bold md:text-3xl">
              Welcome back, {user?.full_name?.split(" ")[0] || "User"}!
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
              {isBusiness
                ? "Monitor customer sentiment, track brand perception, and uncover actionable feedback trends."
                : "Understand the emotions behind every conversation. Your personal sentiment intelligence starts here."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/analyze-tweet")}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-blue-800"
          >
            <Sparkles size={18} />
            Analyze Tweet
            <ArrowRight size={16} />
          </button>
        </section>

        {/* Statistics */}
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">
                {isBusiness ? "Brand Activity" : "Your Activity"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Live sentiment metrics aggregated from your saved analyses.
              </p>
            </div>
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => handleSearch("")}
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Clear search filter: &ldquo;{searchQuery.trim()}&rdquo;
              </button>
            )}
          </div>

          <StatCards stats={overview?.stats} isBusiness={isBusiness} />
        </section>

        {/* Quick Analysis */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-semibold">Quick Analysis</h2>
            <p className="mt-1 text-sm text-slate-500">
              Choose the type of content you want to analyze.
            </p>
          </div>

          <QuickAnalysisCards onNavigate={handleQuickAction} />
        </section>

        {/* Analytics */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-semibold">
              Sentiment & Emotion Analytics
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Explore the sentiment and emotions in your analyzed content.
            </p>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <SentimentOverview data={overview?.sentiment_distribution} />
              <EmotionIntelligence data={overview?.emotion_distribution} />
            </div>
          )}
        </section>

        {/* Recent Analyses and Insights */}
        <section>
          <div className="mb-4">
            <h2 className="text-lg font-semibold">Your Insights</h2>
            <p className="mt-1 text-sm text-slate-500">
              Review your latest activity and AI-generated insights.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <RecentAnalyses
              analyses={overview?.recent_analyses || []}
              onSeeAll={() => navigate("/history")}
              onOpenResult={(id) => navigate(`/results/${id}`)}
            />

            <PersonalInsights
              insights={overview?.insights || []}
              isBusiness={isBusiness}
              onOpenAssistant={() => navigate("/ai-assistant")}
            />
          </div>
        </section>

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} TweetSense. Social Sentiment Intelligence.
        </footer>
      </main>
    </DashboardShell>
  );
}

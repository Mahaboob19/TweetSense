
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowRight, Sparkles } from "lucide-react";

import DashboardSidebar from "../components/DashboardSidebar";
import DashboardNavbar from "../components/DashboardNavbar";
import StatCards from "../components/StatCards";
import QuickAnalysisCards from "../components/QuickAnalysisCards";
import SentimentOverview from "../components/SentimentOverview";
import EmotionIntelligence from "../components/EmotionIntelligence";
import RecentAnalyses from "../components/RecentAnalyses";
import PersonalInsights from "../components/PersonalInsights";

import { logoutUser } from "../../auth/services/authService";

export default function OverviewPage({ user }) {
  const navigate = useNavigate();

  // Sidebar navigation
  const handleSidebarNavigation = (item) => {
  const availableRoutes = [
    "/dashboard",
    "/analyze-tweet",
    "/analyze-long-post",
    "/analyze-comments",
    "/history",
    "/settings",
  ];

    if (availableRoutes.includes(item.path)) {
      navigate(item.path);
      return;
    }

    toast.info(`${item.label} module is coming soon!`);
  };

  // Quick analysis navigation
  const handleQuickAction = (path) => {
    if (path === "/analyze-tweet") {
      navigate(path);
      return;
    }

    toast.info("This analysis module is coming soon!");
  };

  // Logout
  const handleLogout = () => {
    logoutUser();

    toast.success("Logged out successfully!");

    navigate("/login?type=personal", {
      replace: true,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      <DashboardSidebar
        activeItem="Overview"
        onNavigate={handleSidebarNavigation}
        user={user}
        onLogout={handleLogout}
      />

      <div className="min-h-screen md:ml-64">

        <DashboardNavbar user={user} />

        <main className="mx-auto max-w-[1600px] space-y-7 p-4 sm:p-5 md:p-8">

          {/* Welcome */}
          <section className="flex flex-col justify-between gap-5 rounded-2xl border border-blue-100 bg-gradient-to-r from-white via-blue-50 to-teal-50 p-6 shadow-sm md:flex-row md:items-center md:p-8">

            <div>
              <p className="text-sm font-semibold text-blue-700">
                PERSONAL DASHBOARD
              </p>

              <h1 className="mt-2 text-2xl font-bold md:text-3xl">
                Welcome back, {user?.full_name?.split(" ")[0] || "User"}!
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                Understand the emotions behind every conversation.
                Your personal sentiment intelligence starts here.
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
            <div className="mb-4">
              <h2 className="text-lg font-semibold">Your Activity</h2>
              <p className="mt-1 text-sm text-slate-500">
                A quick look at your personal analysis activity.
              </p>
            </div>

            <StatCards />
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

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
              <SentimentOverview />
              <EmotionIntelligence />
            </div>
          </section>

          {/* Recent Analyses and Insights */}
          <section>
            <div className="mb-4">
              <h2 className="text-lg font-semibold">Your Insights</h2>
              <p className="mt-1 text-sm text-slate-500">
                Review your latest activity and personal insights.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

              <RecentAnalyses
                onSeeAll={() =>
                  handleSidebarNavigation({
                    label: "My History",
                    path: "/history",
                  })
                }
              />

              <PersonalInsights
                onOpenAssistant={() =>
                  handleSidebarNavigation({
                    label: "AI Assistant",
                    path: "/ai-assistant",
                  })
                }
              />

            </div>
          </section>

          <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} TweetSense.
            Personal Sentiment Intelligence.
          </footer>

        </main>
      </div>
    </div>
  );
}


import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { BrainCircuit } from "lucide-react";

import DashboardSidebar from "../../dashboard/components/DashboardSidebar";
import DashboardNavbar from "../../dashboard/components/DashboardNavbar";

import SinglePostForm from "../components/SinglePostForm";
import LongPostForm from "../components/LongPostForm";
import MultipleCommentsForm from "../components/MultipleCommentsForm";

import { logoutUser } from "../../auth/services/authService";

const analysisModes = {
  single: {
    title: "Analyze Tweet",
    activeItem: "Analyze Tweet",
  },
  long: {
    title: "Analyze Long Post",
    activeItem: "Analyze Long Post",
  },
  multiple: {
    title: "Analyze Multiple Comments",
    activeItem: "Analyze Multiple Comments",
  },
};

export default function AnalyzeContentPage({ user, mode = "single" }) {
  const navigate = useNavigate();

  const currentMode = analysisModes[mode] || analysisModes.single;

  const handleNavigation = (item) => {
    const routes = {
      "/dashboard": "/dashboard",
      "/analyze-tweet": "/analyze-tweet",
      "/analyze-long-post": "/analyze-long-post",
      "/analyze-comments": "/analyze-comments",
      "/history": "/history",
      "/settings": "/settings",
    };

    if (routes[item.path]) {
      navigate(routes[item.path]);
      return;
    }

    toast.info(`${item.label} module is coming soon!`);
  };

  const handleLogout = () => {
    logoutUser();

    toast.success("Logged out successfully!");

    navigate("/login?type=personal", {
      replace: true,
    });
  };

  const handleAnalyze = (content) => {
    // Actual FastAPI integration will be connected next.
    // Do not display fabricated sentiment predictions.
    toast.info(
      "Input received. Sentiment analysis API integration is pending."
    );

    console.log("Analysis mode:", mode);
    console.log("Analysis input:", content);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* Sidebar */}
      <DashboardSidebar
        activeItem={currentMode.activeItem}
        onNavigate={handleNavigation}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Content */}
      <div className="min-h-screen md:ml-64">

        {/* Navbar */}
        <DashboardNavbar user={user} />

        <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">

          {/* Page Heading */}
          <section>
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
              <BrainCircuit size={18} />
              TWEETSENSE ANALYSIS
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Analyze Content
            </h1>
          </section>

          {/* Dynamic Analysis Form */}
          {mode === "single" && (
            <SinglePostForm onAnalyze={handleAnalyze} />
          )}

          {mode === "long" && (
            <LongPostForm onAnalyze={handleAnalyze} />
          )}

          {mode === "multiple" && (
            <MultipleCommentsForm onAnalyze={handleAnalyze} />
          )}

          {/* Information */}
          <section className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
            <BrainCircuit
              size={19}
              className="mt-0.5 shrink-0 text-blue-700"
            />

            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                AI-Powered Sentiment Intelligence
              </h3>

              <p className="mt-1 text-xs leading-5 text-slate-600">
                {mode === "single" &&
                  "Analyze individual tweets, comments and short customer opinions to identify sentiment and emotions."}

                {mode === "long" &&
                  "Analyze lengthy reviews and multi-paragraph feedback to understand sentiment across the entire post."}

                {mode === "multiple" &&
                  "Analyze multiple customer comments together using text input or CSV upload for aggregate sentiment insights."}
              </p>
            </div>
          </section>

        </main>
      </div>
    </div>
  );
}

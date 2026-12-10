
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { History, SearchCheck, Info } from "lucide-react";

import DashboardSidebar from "../../dashboard/components/DashboardSidebar";
import DashboardNavbar from "../../dashboard/components/DashboardNavbar";

import HistoryFilters from "../components/HistoryFilters";
import HistoryCard from "../components/HistoryCard";
import HistoryEmptyState from "../components/HistoryEmptyState";

import {
  initialHistoryData,
  sentimentOptions,
  sourceOptions,
} from "../data/historyData";

import { logoutUser } from "../../auth/services/authService";

export default function HistoryPage({ user }) {
  const navigate = useNavigate();

  const [history, setHistory] = useState(initialHistoryData);

  const [search, setSearch] = useState("");
  const [sentiment, setSentiment] = useState("all");
  const [source, setSource] = useState("all");
  const [date, setDate] = useState("");

  // Sidebar navigation
  const handleNavigation = (item) => {
    const routes = {
      "/dashboard": "/dashboard",
      "/analyze-tweet": "/analyze-tweet",
      "/analyze-long-post": "/analyze-long-post",
      "/analyze-comments": "/analyze-comments",
      "/history": "/history",
      "/settings": "/settings",
    };

    const destination = routes[item.path];

    if (destination) {
      navigate(destination);
      return;
    }

    toast.info(`${item.label} module is coming soon!`);
  };

  // Logout
  const handleLogout = () => {
    logoutUser();

    toast.success("Logged out successfully!");

    navigate("/login?type=personal", {
      replace: true,
    });
  };

  // Search and filter history
  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.content.toLowerCase().includes(query) ||
        item.source.toLowerCase().includes(query);

      const matchesSentiment =
        sentiment === "all" ||
        item.sentiment === sentiment;

      const matchesSource =
        source === "all" ||
        item.type === source;

      const matchesDate =
        !date || item.date === date;

      return (
        matchesSearch &&
        matchesSentiment &&
        matchesSource &&
        matchesDate
      );
    });
  }, [history, search, sentiment, source, date]);

  const clearFilters = () => {
    setSearch("");
    setSentiment("all");
    setSource("all");
    setDate("");
  };

  // Open Results - results page integration is pending
  const handleOpenResults = (item) => {
    toast.info(
      `Results for "${item.title}" will be available after results integration.`
    );
  };

  // Ask AI - assistant integration is pending
  const handleAskAI = (item) => {
    toast.info(
      `AI Assistant integration for "${item.title}" is coming next.`
    );
  };

  // Remove current history entry
  const handleDelete = (id) => {
    setHistory((previous) =>
      previous.filter((item) => item.id !== id)
    );

    toast.success("History entry removed from this preview.");
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    sentiment !== "all" ||
    source !== "all" ||
    Boolean(date);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* Sidebar */}
      <DashboardSidebar
        activeItem="My History"
        onNavigate={handleNavigation}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Layout */}
      <div className="min-h-screen md:ml-64">

        {/* Navbar */}
        <DashboardNavbar user={user} />

        <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">

          {/* Page Header */}
          <section>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <History size={22} />
              </div>

              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  My History
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  Search, inspect, and continue asking questions about your previous analyses.
                </p>
              </div>
            </div>
          </section>

          {/* Preview Data Notice */}
          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
            <Info
              size={17}
              className="mt-0.5 shrink-0 text-blue-700"
            />

            <p className="text-xs leading-5 text-blue-800">
              <strong>Preview mode:</strong> These are sample history
              records for interface development. MongoDB history
              retrieval and permanent deletion will be connected
              through the backend later.
            </p>
          </div>

          {/* Filters */}
          <HistoryFilters
            search={search}
            setSearch={setSearch}
            sentiment={sentiment}
            setSentiment={setSentiment}
            source={source}
            setSource={setSource}
            date={date}
            setDate={setDate}
            sentimentOptions={sentimentOptions}
            sourceOptions={sourceOptions}
            onClear={clearFilters}
          />

          {/* Results Heading */}
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <SearchCheck size={19} className="text-blue-700" />
                  Previous Analyses
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {filteredHistory.length} of {history.length} records
                </p>
              </div>
            </div>

            {/* History Cards */}
            {filteredHistory.length > 0 ? (
              <div className="space-y-4">
                {filteredHistory.map((item) => (
                  <HistoryCard
                    key={item.id}
                    item={item}
                    onOpenResults={handleOpenResults}
                    onAskAI={handleAskAI}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            ) : (
              <HistoryEmptyState
                isFiltered={hasActiveFilters}
              />
            )}
          </section>

          {/* Footer */}
          <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
            © {new Date().getFullYear()} TweetSense.
            Personal Sentiment Intelligence.
          </footer>

        </main>
      </div>
    </div>
  );
}

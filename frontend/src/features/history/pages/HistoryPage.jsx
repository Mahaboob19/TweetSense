import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { History, SearchCheck } from "lucide-react";

import DashboardShell from "../../dashboard/components/DashboardShell";
import HistoryFilters from "../components/HistoryFilters";
import HistoryCard from "../components/HistoryCard";
import HistoryEmptyState from "../components/HistoryEmptyState";
import { sentimentOptions, sourceOptions } from "../data/historyData";
import { deleteAnalysis, getAnalyses } from "../../../services/analysisService";

export default function HistoryPage({ user }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [history, setHistory] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [sentiment, setSentiment] = useState("all");
  const [source, setSource] = useState("all");
  const [date, setDate] = useState("");

  const fetchHistory = async (filters) => {
    setLoading(true);
    try {
      const data = await getAnalyses({
        search: filters.search.trim() || undefined,
        sentiment: filters.sentiment !== "all" ? filters.sentiment : undefined,
        type: filters.source !== "all" ? filters.source : undefined,
        date: filters.date || undefined,
      });
      setHistory(data.items || []);
      setTotal(data.total || 0);
    } catch {
      toast.error("Unable to load analysis history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchHistory({ search, sentiment, source, date });
    }, 200);
    return () => clearTimeout(timer);
  }, [search, sentiment, source, date]);

  const clearFilters = () => {
    setSearch("");
    setSentiment("all");
    setSource("all");
    setDate("");
  };

  const handleOpenResults = (item) => {
    navigate(`/results/${item.id}`);
  };

  const handleAskAI = (item) => {
    navigate(`/ai-assistant?analysisId=${item.id}`);
  };

  const handleDelete = async (id) => {
    try {
      await deleteAnalysis(id);
      setHistory((previous) => previous.filter((item) => item.id !== id));
      setTotal((prev) => Math.max(0, prev - 1));
      toast.success("Analysis deleted permanently.");
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Unable to delete analysis.");
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    sentiment !== "all" ||
    source !== "all" ||
    Boolean(date);

  return (
    <DashboardShell
      activeItem="My History"
      user={user}
      searchValue={search}
      onSearchSubmit={(val) => setSearch(val)}
    >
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
                Search, inspect, export, and ask AI questions about your saved analyses.
              </p>
            </div>
          </div>
        </section>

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
                {history.length} of {total} records
              </p>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : history.length > 0 ? (
            <div className="space-y-4">
              {history.map((item) => (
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
            <HistoryEmptyState isFiltered={hasActiveFilters} />
          )}
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} TweetSense. Social Sentiment Intelligence.
        </footer>
      </main>
    </DashboardShell>
  );
}

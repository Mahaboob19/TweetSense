import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, Layers3, ScanSearch, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

import DashboardShell from "../../dashboard/components/DashboardShell";
import XRayClauseHighlight from "../components/XRayClauseHighlight";
import {
  analyzeOpinionXRayText,
  getOpinionXRay,
} from "../../../services/businessService";

const SAMPLE_XRAY_TEXT =
  "I recently purchased this product and the interface is amazing and onboarding was super fast. However, delivery took too long and customer support took two days to respond. Overall, the build quality is solid.";

const SENTIMENT_BADGE = {
  POSITIVE: "border-teal-200 bg-teal-50 text-teal-700",
  NEGATIVE: "border-rose-200 bg-rose-50 text-rose-700",
  MIXED: "border-amber-200 bg-amber-50 text-amber-700",
  NEUTRAL: "border-blue-200 bg-blue-50 text-blue-700",
};

const CLAUSE_ROW = {
  POSITIVE: "border-l-4 border-l-teal-500 bg-teal-50/50",
  NEGATIVE: "border-l-4 border-l-rose-500 bg-rose-50/50",
  MIXED: "border-l-4 border-l-amber-500 bg-amber-50/50",
  NEUTRAL: "border-l-4 border-l-slate-300 bg-slate-50",
};

export default function OpinionXRayPage({ user }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const recordIdParam = searchParams.get("recordId");

  const [records, setRecords] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [liveResult, setLiveResult] = useState(null);
  const [content, setContent] = useState("");
  const [includeInBrand, setIncludeInBrand] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  const loadRecords = async (recId = recordIdParam) => {
    setLoading(true);
    try {
      const data = await getOpinionXRay({ recordId: recId || undefined });
      setRecords(data.records || []);
      setSelectedRecord(data.selected_record || null);
    } catch {
      toast.error("Unable to load Opinion X-Ray records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getOpinionXRay({ recordId: recordIdParam || undefined });
        if (active) {
          setRecords(data.records || []);
          setSelectedRecord(data.selected_record || null);
        }
      } catch {
        if (active) toast.error("Unable to load Opinion X-Ray records.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [recordIdParam]);

  const handleAnalyzeLive = async (event) => {
    event.preventDefault();
    if (!content.trim() || analyzing) return;
    setAnalyzing(true);
    try {
      const res = await analyzeOpinionXRayText({
        content: content.trim(),
        include_in_brand_analytics: includeInBrand,
      });
      setLiveResult(res);
      if (res.saved_record) {
        setSelectedRecord(res.saved_record);
        await loadRecords(res.saved_record.id);
        toast.success("Opinion X-Ray completed and added to Brand Analytics!");
      } else {
        setSelectedRecord(null);
        toast.success("Opinion X-Ray analysis completed!");
      }
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Unable to analyze content.");
    } finally {
      setAnalyzing(false);
    }
  };

  const activeInspection = liveResult && !selectedRecord ? liveResult : selectedRecord || liveResult;

  return (
    <DashboardShell activeItem="Opinion X-Ray" user={user}>
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              <ScanSearch size={26} className="text-blue-700" />
              Opinion X-Ray
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Clause-level sentiment highlighting, aspect polarity breakdown, and emotion signals.
            </p>
          </div>
        </section>

        {/* Live X-Ray Inspector Form */}
        <form
          onSubmit={handleAnalyzeLive}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <Layers3 size={18} />
              </div>
              <h2 className="text-sm font-semibold text-slate-900">
                Run Live Opinion X-Ray
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setContent(SAMPLE_XRAY_TEXT)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
            >
              <Sparkles size={14} />
              Load Sample Mixed Review
            </button>
          </div>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={25000}
            rows={4}
            placeholder="Paste a tweet, product review, or multi-paragraph customer feedback to inspect clause-by-clause sentiment..."
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {content.length.toLocaleString()} / 25,000 chars
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={includeInBrand}
                  onChange={(e) => setIncludeInBrand(e.target.checked)}
                  className="h-4 w-4 rounded accent-blue-700"
                />
                Include this feedback in Business Brand Analytics
              </label>

              <button
                type="submit"
                disabled={!content.trim() || analyzing}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-40 sm:text-sm"
              >
                <ScanSearch size={16} />
                {analyzing ? "Inspecting..." : "Inspect Opinion X-Ray"}
              </button>
            </div>
          </div>
        </form>

        {/* Inspection Workspace */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Stored Brand Records Selector */}
          <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Monitored Brand Records ({records.length})
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Select any record to inspect its clause-level Opinion X-Ray.
            </p>

            {loading ? (
              <div className="mt-4 space-y-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-16 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : records.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                No stored brand records yet. Run Live X-Ray above or import mentions in Data Sources.
              </div>
            ) : (
              <div className="mt-4 max-h-[520px] space-y-2 overflow-y-auto pr-1">
                {records.map((rec) => {
                  const isActive = selectedRecord?.id === rec.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        setSelectedRecord(rec);
                        setLiveResult(null);
                        setSearchParams({ recordId: rec.id });
                      }}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        isActive
                          ? "border-blue-400 bg-blue-50/70"
                          : "border-slate-100 bg-slate-50 hover:border-blue-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="truncate font-semibold text-slate-700">
                          {rec.brand} · {rec.author}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            SENTIMENT_BADGE[rec.sentiment] || SENTIMENT_BADGE.NEUTRAL
                          }`}
                        >
                          {rec.sentiment}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate-700">
                        {rec.content}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Right: Active X-Ray Inspection Panel */}
          <section className="space-y-5 xl:col-span-8">
            {!activeInspection ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                Paste feedback above or select a monitored record on the left to inspect its Opinion X-Ray.
              </div>
            ) : (
              <>
                <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${
                          SENTIMENT_BADGE[activeInspection.sentiment] || SENTIMENT_BADGE.NEUTRAL
                        }`}
                      >
                        {activeInspection.sentiment}
                      </span>
                      <span className="text-xs text-slate-500">
                        Polarity:{" "}
                        <strong className="text-slate-800">
                          {Number(activeInspection.polarity || 0) >= 0 ? "+" : ""}
                          {Number(activeInspection.polarity || 0).toFixed(2)}
                        </strong>
                      </span>
                      <span className="text-xs text-slate-500">
                        · Confidence:{" "}
                        <strong className="text-slate-800">
                          {Math.round((activeInspection.confidence || 0) * 100)}%
                        </strong>
                      </span>
                      <span className="text-xs text-slate-500">
                        · Emotion:{" "}
                        <strong className="text-slate-800">
                          {activeInspection.dominant_emotion}
                        </strong>
                      </span>
                    </div>

                    {activeInspection.topics?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {activeInspection.topics.map((t) => (
                          <span
                            key={t}
                            className="rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Inline Clause Highlights
                    </h3>
                    <XRayClauseHighlight
                      clauses={activeInspection.opinion_xray}
                      fallbackText={activeInspection.content}
                    />
                  </div>
                </article>

                {/* Clause Breakdown List */}
                {activeInspection.opinion_xray?.length > 0 && (
                  <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                      <CheckCircle2 size={18} className="text-teal-600" />
                      Clause-by-Clause Sentiment Breakdown ({activeInspection.opinion_xray.length})
                    </h3>

                    <div className="mt-4 space-y-2.5">
                      {activeInspection.opinion_xray.map((clause, idx) => (
                        <div
                          key={clause.index ?? idx}
                          className={`flex flex-col justify-between gap-2 rounded-xl border border-slate-100 p-3.5 sm:flex-row sm:items-center ${
                            CLAUSE_ROW[clause.sentiment] || CLAUSE_ROW.NEUTRAL
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm text-slate-800">{clause.text}</p>
                            {clause.signals?.length > 0 && (
                              <p className="mt-1 text-xs text-slate-500">
                                Signals: {clause.signals.join(", ")} · Emotion:{" "}
                                {clause.dominant_emotion}
                              </p>
                            )}
                          </div>
                          <span
                            className={`w-fit shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                              SENTIMENT_BADGE[clause.sentiment] || SENTIMENT_BADGE.NEUTRAL
                            }`}
                          >
                            {clause.sentiment}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>
                )}

                {/* Aspects */}
                {activeInspection.aspects?.length > 0 && (
                  <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                    <h3 className="text-base font-semibold text-slate-900">
                      Aspect-Based Sentiment
                    </h3>
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full min-w-[460px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                            <th className="py-2.5 pr-4">Aspect</th>
                            <th className="py-2.5 px-3">Sentiment</th>
                            <th className="py-2.5 px-3">Mentions</th>
                            <th className="py-2.5 pl-3">Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {activeInspection.aspects.map((row) => (
                            <tr key={row.aspect}>
                              <td className="py-2.5 pr-4 font-semibold text-slate-900">
                                {row.aspect}
                              </td>
                              <td className="py-2.5 px-3">
                                <span
                                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                    SENTIMENT_BADGE[row.sentiment] || SENTIMENT_BADGE.NEUTRAL
                                  }`}
                                >
                                  {row.sentiment}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-600">{row.mentions}</td>
                              <td className="py-2.5 pl-3 font-mono text-xs text-slate-700">
                                {row.score >= 0 ? `+${row.score}` : row.score}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </article>
                )}
              </>
            )}
          </section>
        </div>

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} TweetSense. AI Social Intelligence.
        </footer>
      </main>
    </DashboardShell>
  );
}

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Download,
  Sparkles,
  Tag,
  Layers,
  MessageSquare,
  ScanSearch,
  Search,
  CheckCircle2,
} from "lucide-react";
import toast from "react-hot-toast";

import { exportAnalysisCsv } from "../../../services/analysisService";

const SENTIMENT_BADGE = {
  POSITIVE: "border-teal-200 bg-teal-50 text-teal-700",
  NEGATIVE: "border-rose-200 bg-rose-50 text-rose-700",
  MIXED: "border-amber-200 bg-amber-50 text-amber-700",
  NEUTRAL: "border-blue-200 bg-blue-50 text-blue-700",
};

const XRAY_STYLES = {
  POSITIVE: "border-l-4 border-l-teal-500 bg-teal-50/50",
  NEGATIVE: "border-l-4 border-l-rose-500 bg-rose-50/50",
  MIXED: "border-l-4 border-l-amber-500 bg-amber-50/50",
  NEUTRAL: "border-l-4 border-l-slate-300 bg-slate-50",
};

export default function AnalysisResultPanel({ analysis }) {
  const navigate = useNavigate();
  const [commentFilter, setCommentFilter] = useState("all");
  const [commentSearch, setCommentSearch] = useState("");
  const [exporting, setExporting] = useState(false);

  const filteredComments = useMemo(() => {
    if (!analysis?.comments?.length) return [];
    const q = commentSearch.trim().toLowerCase();
    return analysis.comments.filter((item) => {
      const matchesSent =
        commentFilter === "all" || item.sentiment === commentFilter;
      const matchesQuery = !q || item.text.toLowerCase().includes(q);
      return matchesSent && matchesQuery;
    });
  }, [analysis, commentFilter, commentSearch]);

  if (!analysis) return null;

  const breakdown = analysis.sentiment_breakdown || {};
  const emotions = analysis.emotions || [];
  const aspects = analysis.aspects || [];
  const keywords = analysis.keywords || [];
  const opinionXray = analysis.opinion_xray || [];
  const paragraphs = analysis.paragraphs || [];
  const comments = analysis.comments || [];
  const confidencePct = Math.round((analysis.confidence || 0) * 100);

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportAnalysisCsv(analysis.id);
      toast.success("CSV report downloaded.");
    } catch {
      toast.error("Unable to export report.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Summary Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span
                className={`rounded-full border px-3 py-1 font-bold ${
                  SENTIMENT_BADGE[analysis.sentiment] || SENTIMENT_BADGE.NEUTRAL
                }`}
              >
                {analysis.sentiment}
              </span>
              <span>•</span>
              <span className="capitalize">
                {String(analysis.type || "single_post").replace("_", " ")}
              </span>
              <span>•</span>
              <span>{analysis.source}</span>
              {analysis.date && (
                <>
                  <span>•</span>
                  <span>
                    {analysis.date} {analysis.time ? `· ${analysis.time}` : ""}
                  </span>
                </>
              )}
            </div>

            <h2 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">
              {analysis.title}
            </h2>

            {analysis.summary && (
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {analysis.summary}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <Download size={15} />
              {exporting ? "Exporting..." : "Export CSV"}
            </button>

            <button
              type="button"
              onClick={() => navigate(`/ai-assistant?analysisId=${analysis.id}`)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-800"
            >
              <Sparkles size={15} />
              Ask AI About This
            </button>
          </div>
        </div>

        {/* Key KPI Metrics */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Confidence</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {confidencePct}%
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Polarity Score</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {Number(analysis.polarity || 0) >= 0 ? "+" : ""}
              {Number(analysis.polarity || 0).toFixed(2)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Dominant Emotion</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {analysis.dominant_emotion || "Other"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">
              {comments.length > 0 ? "Comments Analyzed" : "Word Count"}
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {comments.length > 0
                ? analysis.metrics?.total_comments ?? comments.length
                : analysis.metrics?.word_count ?? 0}
            </p>
          </div>
        </div>
      </section>

      {/* Sentiment Breakdown & Emotions */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Sentiment Distribution */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h3 className="text-base font-semibold text-slate-900">
            Sentiment Breakdown
          </h3>

          <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              style={{ width: `${breakdown.positive || 0}%` }}
              className="bg-emerald-500"
              title={`Positive: ${breakdown.positive || 0}%`}
            />
            <div
              style={{ width: `${breakdown.mixed || 0}%` }}
              className="bg-amber-500"
              title={`Mixed: ${breakdown.mixed || 0}%`}
            />
            <div
              style={{ width: `${breakdown.neutral || 0}%` }}
              className="bg-indigo-400"
              title={`Neutral: ${breakdown.neutral || 0}%`}
            />
            <div
              style={{ width: `${breakdown.negative || 0}%` }}
              className="bg-rose-500"
              title={`Negative: ${breakdown.negative || 0}%`}
            />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Positive", val: breakdown.positive || 0, dot: "bg-emerald-500" },
              { label: "Mixed", val: breakdown.mixed || 0, dot: "bg-amber-500" },
              { label: "Neutral", val: breakdown.neutral || 0, dot: "bg-indigo-400" },
              { label: "Negative", val: breakdown.negative || 0, dot: "bg-rose-500" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3"
              >
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} />
                  {item.label}
                </div>
                <p className="mt-1 text-lg font-bold text-slate-900">{item.val}%</p>
              </div>
            ))}
          </div>

          {keywords.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <Tag size={14} className="text-blue-700" />
                Key Signals & Keywords
              </p>
              <div className="flex flex-wrap gap-2">
                {keywords.map((kw, i) => (
                  <span
                    key={`${kw.term}-${i}`}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${
                      SENTIMENT_BADGE[kw.sentiment] ||
                      "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    {kw.term}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Emotion Distribution */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h3 className="text-base font-semibold text-slate-900">
            Emotion Intelligence
          </h3>

          <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {emotions.map((emotion) => (
              <div
                key={emotion.label}
                className="flex flex-col items-center justify-end rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
              >
                <span className="mb-2 text-xs font-semibold text-slate-600">
                  {emotion.value}%
                </span>
                <div className="flex h-20 w-full items-end justify-center">
                  <div
                    className="w-7 rounded-t-md transition-all"
                    style={{
                      height: `${Math.max(emotion.value > 0 ? 14 : 0, emotion.value)}%`,
                      backgroundColor: emotion.color,
                    }}
                  />
                </div>
                <span className="mt-2 text-lg">{emotion.emoji}</span>
                <span className="mt-0.5 text-center text-[11px] font-medium text-slate-600">
                  {emotion.label}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Aspect Table */}
      {aspects.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <ScanSearch size={18} className="text-blue-700" />
            Aspect-Level Sentiment Table
          </h3>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">Aspect</th>
                  <th className="py-3 px-4">Sentiment</th>
                  <th className="py-3 px-4">Mentions</th>
                  <th className="py-3 px-4">Positive</th>
                  <th className="py-3 px-4">Negative</th>
                  <th className="py-3 pl-4">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {aspects.map((row) => (
                  <tr key={row.aspect}>
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      {row.aspect}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          SENTIMENT_BADGE[row.sentiment] || SENTIMENT_BADGE.NEUTRAL
                        }`}
                      >
                        {row.sentiment}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{row.mentions}</td>
                    <td className="py-3 px-4 text-teal-700">{row.positive}</td>
                    <td className="py-3 px-4 text-rose-700">{row.negative}</td>
                    <td className="py-3 pl-4 font-mono text-xs text-slate-700">
                      {row.score >= 0 ? `+${row.score}` : row.score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Paragraph Breakdown (Long Post) */}
      {paragraphs.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Layers size={18} className="text-blue-700" />
            Paragraph-by-Paragraph Analysis ({paragraphs.length})
          </h3>

          <div className="mt-4 space-y-3">
            {paragraphs.map((para) => (
              <article
                key={para.index}
                className={`rounded-xl border border-slate-100 p-4 ${
                  XRAY_STYLES[para.sentiment] || XRAY_STYLES.NEUTRAL
                }`}
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700">
                    Paragraph {para.index}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">
                      Emotion: {para.dominant_emotion}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-bold ${
                        SENTIMENT_BADGE[para.sentiment] || SENTIMENT_BADGE.NEUTRAL
                      }`}
                    >
                      {para.sentiment}
                    </span>
                  </div>
                </div>
                <p className="text-sm leading-6 text-slate-700">{para.text}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Opinion X-Ray (Single & Long Post) */}
      {opinionXray.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <CheckCircle2 size={18} className="text-teal-600" />
            Opinion X-Ray (Clause Highlights)
          </h3>

          <div className="mt-4 space-y-2.5">
            {opinionXray.map((clause) => (
              <div
                key={clause.index}
                className={`flex flex-col justify-between gap-2 rounded-xl border border-slate-100 p-3.5 sm:flex-row sm:items-center ${
                  XRAY_STYLES[clause.sentiment] || XRAY_STYLES.NEUTRAL
                }`}
              >
                <p className="text-sm text-slate-800">{clause.text}</p>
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
        </section>
      )}

      {/* Individual Comments List (Multiple Comments Mode) */}
      {comments.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <MessageSquare size={18} className="text-blue-700" />
              Analyzed Comments ({filteredComments.length} of {comments.length})
            </h3>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={commentSearch}
                  onChange={(e) => setCommentSearch(e.target.value)}
                  placeholder="Filter comments..."
                  className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-400 focus:bg-white"
                />
              </div>

              <select
                value={commentFilter}
                onChange={(e) => setCommentFilter(e.target.value)}
                aria-label="Filter analyzed comments by sentiment"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none focus:border-blue-400 focus:bg-white"
              >
                <option value="all">All Sentiments</option>
                <option value="POSITIVE">Positive</option>
                <option value="NEGATIVE">Negative</option>
                <option value="MIXED">Mixed</option>
                <option value="NEUTRAL">Neutral</option>
              </select>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {filteredComments.map((item) => (
              <div
                key={item.index}
                className={`flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-3.5 sm:flex-row sm:items-center ${
                  XRAY_STYLES[item.sentiment] || XRAY_STYLES.NEUTRAL
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm text-slate-800">
                    <span className="mr-2 font-semibold text-slate-400">
                      #{item.index}
                    </span>
                    {item.text}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Emotion: {item.dominant_emotion} · Confidence:{" "}
                    {Math.round(item.confidence * 100)}%
                  </p>
                </div>

                <span
                  className={`w-fit shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    SENTIMENT_BADGE[item.sentiment] || SENTIMENT_BADGE.NEUTRAL
                  }`}
                >
                  {item.sentiment}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

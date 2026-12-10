import { ArrowRight } from "lucide-react";

const sentimentStyles = {
  POSITIVE: "bg-teal-50 text-teal-700",
  NEGATIVE: "bg-rose-50 text-rose-700",
  MIXED: "bg-amber-50 text-amber-700",
  NEUTRAL: "bg-blue-50 text-blue-700",
};

export default function RecentAnalyses({
  analyses = [],
  onSeeAll,
  onOpenResult,
}) {
  return (
    <section className="min-h-[300px] rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900">
          Recent Analyses
        </h3>

        <button
          type="button"
          onClick={onSeeAll}
          className="flex shrink-0 items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-800"
        >
          See all
          <ArrowRight size={15} />
        </button>
      </div>

      {analyses.length === 0 ? (
        <div className="flex min-h-[190px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          No analyses yet. Submit a tweet, long post, or CSV batch to see your recent activity.
        </div>
      ) : (
        <div className="space-y-3">
          {analyses.map((analysis) => (
            <button
              key={analysis.id}
              type="button"
              onClick={() => onOpenResult?.(analysis.id)}
              className="flex w-full flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 text-left transition hover:border-blue-200 hover:bg-blue-50/40 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <h4 className="truncate text-sm font-semibold text-slate-900">
                  {analysis.title}
                </h4>

                <p className="mt-1 text-xs text-slate-500">
                  {String(analysis.type || "single_post").replace("_", " ")} ·{" "}
                  {analysis.date}
                </p>
              </div>

              <span
                className={`w-fit shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                  sentimentStyles[analysis.sentiment] ||
                  "bg-slate-100 text-slate-600"
                }`}
              >
                {analysis.sentiment}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

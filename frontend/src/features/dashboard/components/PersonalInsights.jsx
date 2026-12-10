import { Sparkles } from "lucide-react";

const DEFAULT_INSIGHTS = [
  "No analyses recorded yet. Start by analyzing a tweet, long review, or CSV batch.",
];

export default function PersonalInsights({
  insights = [],
  onOpenAssistant,
  isBusiness = false,
}) {
  const items = insights.length > 0 ? insights : DEFAULT_INSIGHTS;

  return (
    <section className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50/60 p-5 shadow-sm sm:p-6">
      <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
          <Sparkles size={17} />
        </span>

        {isBusiness ? "Brand Intelligence Insights" : "Personal Insights"}
      </h3>

      <div className="mt-4 space-y-3">
        {items.map((insight, index) => (
          <div
            key={index}
            className="rounded-xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-600"
          >
            {insight}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onOpenAssistant}
        className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
      >
        Open AI Assistant →
      </button>
    </section>
  );
}

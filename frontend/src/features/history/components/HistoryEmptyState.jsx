
import { History, SearchX } from "lucide-react";

export default function HistoryEmptyState({ isFiltered }) {
  return (
    <section className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">

      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
        {isFiltered ? (
          <SearchX size={30} />
        ) : (
          <History size={30} />
        )}
      </div>

      <h3 className="mt-5 text-lg font-semibold text-slate-900">
        {isFiltered
          ? "No matching analyses found"
          : "No analysis history yet"}
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
        {isFiltered
          ? "Try changing your search or filters to find your previous analyses."
          : "Your completed sentiment analyses will appear here. Start by analyzing a tweet or customer review."}
      </p>
    </section>
  );
}

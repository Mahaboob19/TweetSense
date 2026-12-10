
import {
  ExternalLink,
  MessageSquareText,
  Layers3,
  ChartColumn,
  Sparkles,
  Trash2,
  Clock3,
} from "lucide-react";

const sentimentStyles = {
  POSITIVE: "bg-teal-50 text-teal-700 border-teal-100",
  NEGATIVE: "bg-rose-50 text-rose-700 border-rose-100",
  NEUTRAL: "bg-blue-50 text-blue-700 border-blue-100",
  MIXED: "bg-amber-50 text-amber-700 border-amber-100",
};

const typeDetails = {
  single_post: {
    label: "Single Post",
    icon: MessageSquareText,
  },
  long_post: {
    label: "Long Post",
    icon: Layers3,
  },
  multiple_comments: {
    label: "Multiple Comments",
    icon: ChartColumn,
  },
};

export default function HistoryCard({
  item,
  onOpenResults,
  onAskAI,
  onDelete,
}) {
  const type = typeDetails[item.type] || typeDetails.single_post;
  const TypeIcon = type.icon;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-6">

      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">

        {/* History Information */}
        <div className="min-w-0 flex-1">

          {/* Metadata */}
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`rounded-full border px-2.5 py-1 font-bold ${
                sentimentStyles[item.sentiment] ||
                "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              {item.sentiment}
            </span>

            <span className="text-slate-300">•</span>

            <span className="flex items-center gap-1 text-slate-500">
              <TypeIcon size={13} />
              {type.label}
            </span>

            <span className="text-slate-300">•</span>

            <span className="text-slate-500">
              {item.source}
            </span>

            <span className="text-slate-300">•</span>

            <span className="flex items-center gap-1 text-slate-500">
              <Clock3 size={13} />
              {item.date} · {item.time}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-base font-semibold text-slate-900">
            {item.title}
          </h3>

          {/* Original Content */}
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
            {item.content}
          </p>
        </div>

        {/* Actions */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">

          <button
            type="button"
            onClick={() => onOpenResults(item)}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
          >
            <ExternalLink size={15} />
            Open Results
          </button>

          <button
            type="button"
            onClick={() => onAskAI(item)}
            className="inline-flex items-center gap-2 rounded-xl border border-teal-100 bg-teal-50 px-3 py-2.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-100"
          >
            <Sparkles size={15} />
            Ask AI
          </button>

          <button
            type="button"
            onClick={() => onDelete(item.id)}
            title="Delete history"
            aria-label={`Delete ${item.title}`}
            className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 size={17} />
          </button>
        </div>

      </div>
    </article>
  );
}


import {
  MessageSquareText,
  Layers3,
  ChartColumn,
} from "lucide-react";
import toast from "react-hot-toast";

const modes = [
  {
    id: "single",
    label: "Analyze Single Post",
    icon: MessageSquareText,
  },
  {
    id: "long",
    label: "Analyze Long Post",
    icon: Layers3,
  },
  {
    id: "multiple",
    label: "Analyze Multiple Comments",
    icon: ChartColumn,
  },
];

export default function AnalysisModeSelector({
  activeMode = "single",
  onSelect,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
      {modes.map((mode) => {
        const Icon = mode.icon;
        const active = activeMode === mode.id;

        return (
          <button
            key={mode.id}
            type="button"
            onClick={() => {
              if (active) return;

              if (mode.id !== "single") {
                toast.info("This analysis module is coming next.");
                return;
              }

              onSelect?.(mode.id);
            }}
            aria-pressed={active}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition sm:px-4 sm:text-sm ${
              active
                ? "bg-blue-700 text-white shadow-md shadow-blue-700/15"
                : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
            }`}
          >
            <Icon size={17} />
            <span>{mode.label}</span>
          </button>
        );
      })}
    </div>
  );
}

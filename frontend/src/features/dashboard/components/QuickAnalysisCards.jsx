
import {
  MessageSquareText,
  Layers3,
  ChartColumn,
  ArrowUpRight,
} from "lucide-react";

import { quickActions } from "../data/overviewData";

const icons = {
  message: MessageSquareText,
  layers: Layers3,
  chart: ChartColumn,
};

const iconStyles = {
  message: "bg-blue-50 text-blue-700",
  layers: "bg-teal-50 text-teal-700",
  chart: "bg-cyan-50 text-cyan-700",
};

export default function QuickAnalysisCards({ onNavigate }) {
  return (
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {quickActions.map((action) => {
        const Icon = icons[action.icon];

        return (
          <button
            key={action.title}
            type="button"
            onClick={() => onNavigate?.(action.path)}
            className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/5"
          >
            <div className="flex items-center justify-between">
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconStyles[action.icon]}`}
              >
                <Icon size={23} />
              </span>

              <ArrowUpRight
                size={18}
                className="text-slate-300 transition group-hover:text-blue-700"
              />
            </div>

            <h3 className="mt-4 text-base font-semibold text-slate-900">
              {action.title}
            </h3>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              {action.description}
            </p>
          </button>
        );
      })}
    </section>
  );
}

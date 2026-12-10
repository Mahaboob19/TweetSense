import { Building2, Calendar } from "lucide-react";

const PERIODS = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "all", label: "All Time" },
];

export default function BusinessHeaderControls({
  brands = [],
  selectedBrand = "",
  onBrandChange,
  period = "7d",
  onPeriodChange,
  showBrand = true,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {showBrand && brands.length > 0 && (
        <div className="relative flex items-center">
          <Building2
            size={15}
            className="pointer-events-none absolute left-3 text-slate-400"
          />
          <select
            value={selectedBrand}
            onChange={(e) => onBrandChange?.(e.target.value)}
            aria-label="Select brand"
            className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-400 sm:text-sm"
          >
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="relative flex items-center">
        <Calendar
          size={15}
          className="pointer-events-none absolute left-3 text-slate-400"
        />
        <select
          value={period}
          onChange={(e) => onPeriodChange?.(e.target.value)}
          aria-label="Select date range"
          className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-400 sm:text-sm"
        >
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

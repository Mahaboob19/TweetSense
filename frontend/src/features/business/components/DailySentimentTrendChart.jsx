export default function DailySentimentTrendChart({ series = [] }) {
  if (!series || series.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
        No daily trend data available for this selection yet.
      </div>
    );
  }

  const width = 620;
  const height = 210;
  const padX = 28;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    ...series.map((d) => Math.max(d.total || 0, d.positive || 0, d.negative || 0)),
    1
  );

  const toPoint = (idx, val) => {
    const x =
      series.length === 1
        ? padX + plotW / 2
        : padX + (idx / (series.length - 1)) * plotW;
    const y = padTop + plotH - (val / maxVal) * plotH;
    return { x, y };
  };

  const buildPath = (key) =>
    series
      .map((d, idx) => {
        const pt = toPoint(idx, d[key] || 0);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(" ");

  const gridLines = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full overflow-visible">
        {gridLines.map((ratio) => {
          const y = padTop + plotH - ratio * plotH;
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#cbd5e1"
              strokeOpacity="0.35"
              strokeDasharray="3 4"
            />
          );
        })}

        {/* Total dashed line */}
        <polyline
          fill="none"
          stroke="#3b82f6"
          strokeWidth="2.2"
          strokeDasharray="5 4"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={buildPath("total")}
        />

        {/* Positive solid line */}
        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={buildPath("positive")}
        />

        {/* Negative solid line */}
        <polyline
          fill="none"
          stroke="#f43f5e"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={buildPath("negative")}
        />

        {/* Points & X-axis labels */}
        {series.map((d, idx) => {
          const pTotal = toPoint(idx, d.total || 0);
          const pPos = toPoint(idx, d.positive || 0);
          const pNeg = toPoint(idx, d.negative || 0);
          return (
            <g key={d.date || idx}>
              <circle cx={pTotal.x} cy={pTotal.y} r="3" fill="#3b82f6">
                <title>{`${d.label}: Total ${d.total}`}</title>
              </circle>
              <circle cx={pPos.x} cy={pPos.y} r="3" fill="#10b981">
                <title>{`${d.label}: Positive ${d.positive}`}</title>
              </circle>
              <circle cx={pNeg.x} cy={pNeg.y} r="3" fill="#f43f5e">
                <title>{`${d.label}: Negative ${d.negative}`}</title>
              </circle>
              <text
                x={pTotal.x}
                y={height - 8}
                textAnchor="middle"
                fontSize="11"
                fill="#94a3b8"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-end gap-5 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-emerald-500" />
          Positive
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-rose-500" />
          Negative
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-b-2 border-dashed border-blue-500" />
          Total
        </span>
      </div>
    </div>
  );
}

export default function Sparkline({ values = [], color = "#2563eb", height = 34 }) {
  const safeValues = values.length >= 2 ? values : [0, ...values, 0];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const range = max - min || 1;
  const width = 120;
  const pad = 3;

  const points = safeValues
    .map((val, idx) => {
      const x = (idx / Math.max(safeValues.length - 1, 1)) * width;
      const y = height - pad - ((val - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-24 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

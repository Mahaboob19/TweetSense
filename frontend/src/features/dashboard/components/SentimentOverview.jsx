const DEFAULT_SENTIMENT = [
  { label: "Positive", value: 0, color: "#10b981" },
  { label: "Negative", value: 0, color: "#f43f5e" },
  { label: "Neutral", value: 0, color: "#818cf8" },
  { label: "Mixed", value: 0, color: "#f59e0b" },
];

export default function SentimentOverview({ data }) {
  const sentimentData = data && data.length > 0 ? data : DEFAULT_SENTIMENT;

  const total = sentimentData.reduce((sum, item) => sum + item.value, 0);

  const positive =
    sentimentData.find((item) => item.label === "Positive")?.value ?? 0;

  let currentAngle = 0;

  const gradient = sentimentData
    .filter((item) => item.value > 0)
    .map((item) => {
      const start = currentAngle;
      currentAngle += (item.value / total) * 360;

      return `${item.color} ${start}deg ${currentAngle}deg`;
    })
    .join(", ");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-base font-semibold text-slate-900">
        Sentiment Overview
      </h3>

      <div className="mt-6 flex flex-col items-center justify-around gap-6 sm:flex-row">
        {/* Doughnut Chart */}
        <div
          className="relative flex h-44 w-44 shrink-0 items-center justify-center rounded-full"
          style={{
            background:
              total > 0 ? `conic-gradient(${gradient})` : "#e2e8f0",
          }}
          role="img"
          aria-label="Sentiment distribution chart"
        >
          <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
            <span className="text-2xl font-bold text-slate-900">
              {positive}%
            </span>

            <span className="text-xs text-slate-500">Positive</span>
          </div>
        </div>

        {/* Legend */}
        <div className="w-full max-w-xs space-y-4">
          {sentimentData.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-4 text-sm"
            >
              <div className="flex items-center gap-3 text-slate-600">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.label}
              </div>

              <span className="font-semibold text-slate-800">
                {item.value}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

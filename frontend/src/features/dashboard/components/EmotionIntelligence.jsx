
import { emotionData } from "../data/overviewData";

export default function EmotionIntelligence() {
  const maxValue = Math.max(
    ...emotionData.map((item) => item.value),
    1
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

      <h3 className="text-base font-semibold text-slate-900">
        Emotion Intelligence
      </h3>

      <div className="mt-7 grid grid-cols-6 gap-2">
        {emotionData.map((emotion) => (
          <div
            key={emotion.label}
            className="flex min-w-0 flex-col items-center justify-end"
          >
            <span className="mb-3 text-xs font-semibold text-slate-600">
              {emotion.value}%
            </span>

            <div className="flex h-28 w-full items-end justify-center">
              <div
                className="w-9 max-w-full rounded-t-lg transition-all"
                style={{
                  height: `${
                    (emotion.value / maxValue) * 100
                  }%`,
                  minHeight: emotion.value > 0 ? "12px" : "0",
                  background: emotion.color,
                }}
                title={`${emotion.label}: ${emotion.value}%`}
              />
            </div>

            <span className="mt-2 text-xl">
              {emotion.emoji}
            </span>

            <span className="mt-1 text-center text-xs text-slate-500">
              {emotion.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

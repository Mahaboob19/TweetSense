import {
  History,
  Smile,
  TriangleAlert,
  CircleCheck,
} from "lucide-react";

const icons = {
  history: History,
  smile: Smile,
  alert: TriangleAlert,
  "circle-check": CircleCheck,
};

const styles = {
  total: "border-blue-100 bg-blue-50 text-blue-700",
  positive: "border-teal-100 bg-teal-50 text-teal-700",
  negative: "border-rose-100 bg-rose-50 text-rose-700",
  mixed: "border-amber-100 bg-amber-50 text-amber-700",
};

export default function StatCards({ stats, isBusiness = false }) {
  const cards = [
    {
      title: isBusiness ? "Total Brand Analyses" : "Total Personal Analyses",
      value: String(stats?.total_analyses ?? 0),
      type: "total",
      icon: "history",
    },
    {
      title: "Positive Sentiment",
      value: `${stats?.positive_percentage ?? 0}%`,
      type: "positive",
      icon: "smile",
    },
    {
      title: "Negative Sentiment",
      value: `${stats?.negative_percentage ?? 0}%`,
      type: "negative",
      icon: "alert",
    },
    {
      title: "Mixed Sentiment",
      value: String(stats?.mixed_count ?? 0),
      type: "mixed",
      icon: "circle-check",
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((stat) => {
        const Icon = icons[stat.icon];

        return (
          <article
            key={stat.title}
            className={`flex min-h-28 items-center gap-4 rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${styles[stat.type]}`}
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${styles[stat.type]}`}
            >
              <Icon size={23} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-500">{stat.title}</p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                {stat.value}
              </h2>
            </div>
          </article>
        );
      })}
    </section>
  );
}

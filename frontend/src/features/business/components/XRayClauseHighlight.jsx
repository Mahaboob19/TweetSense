const CLAUSE_PILL = {
  POSITIVE: "bg-teal-50 text-teal-700 border border-teal-200",
  NEGATIVE: "bg-rose-50 text-rose-700 border border-rose-200",
  MIXED: "bg-amber-50 text-amber-700 border border-amber-200",
  NEUTRAL: "bg-slate-100 text-slate-700 border border-slate-200",
};

export default function XRayClauseHighlight({ clauses = [], fallbackText = "" }) {
  if (!clauses || clauses.length === 0) {
    return (
      <p className="text-sm leading-6 text-slate-700">
        &ldquo;{fallbackText}&rdquo;
      </p>
    );
  }

  return (
    <p className="flex flex-wrap items-center gap-1.5 text-sm leading-7 text-slate-800">
      <span className="text-slate-400">&ldquo;</span>
      {clauses.map((clause, idx) => (
        <span
          key={clause.index ?? idx}
          title={`${clause.sentiment} (${Math.round((clause.confidence || 0) * 100)}%)`}
          className={`inline-block rounded-md px-2 py-0.5 font-medium ${
            CLAUSE_PILL[clause.sentiment] || CLAUSE_PILL.NEUTRAL
          }`}
        >
          {clause.text}
        </span>
      ))}
      <span className="text-slate-400">&rdquo;</span>
    </p>
  );
}

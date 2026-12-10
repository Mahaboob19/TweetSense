import { useEffect, useState } from "react";
import { Plus, Scale, Star, Upload } from "lucide-react";
import toast from "react-hot-toast";

import DashboardShell from "../../dashboard/components/DashboardShell";
import DailySentimentTrendChart from "../components/DailySentimentTrendChart";
import {
  getCompetitorComparison,
  importCompetitorDataset,
} from "../../../services/businessService";

const BAR_COLORS = ["bg-blue-700", "bg-teal-500", "bg-indigo-500"];

const RISK_TEXT = {
  "Low Risk": "text-teal-700",
  "Moderate Risk": "text-amber-700",
  "High Risk": "text-rose-600",
  "Critical Risk": "text-rose-700",
  "No Data": "text-slate-400",
};

export default function CompetitorComparisonPage({ user }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [yourBrand, setYourBrand] = useState(user?.company_name || "");
  const [compA, setCompA] = useState("Brand B");
  const [compB, setCompB] = useState("Brand C");
  const [period, setPeriod] = useState("7d");

  const [importBrand, setImportBrand] = useState("");
  const [importContent, setImportContent] = useState("");
  const [importing, setImporting] = useState(false);

  const loadComparison = async ({
    b1 = yourBrand,
    b2 = compA,
    b3 = compB,
    p = period,
  } = {}) => {
    setLoading(true);
    try {
      const res = await getCompetitorComparison({
        yourBrand: b1 || undefined,
        compA: b2 || undefined,
        compB: b3 || undefined,
        period: p,
      });
      setData(res);
      if (res.your_brand && !b1) setYourBrand(res.your_brand);
      if (res.comp_a && !b2) setCompA(res.comp_a);
      if (res.comp_b && !b3) setCompB(res.comp_b);
    } catch {
      toast.error("Unable to load competitor comparison.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getCompetitorComparison({
          yourBrand: user?.company_name || undefined,
          compA: "Brand B",
          compB: "Brand C",
          period: "7d",
        });
        if (active) {
          setData(res);
          setYourBrand(res.your_brand || user?.company_name || "");
          setCompA(res.comp_a || "Brand B");
          setCompB(res.comp_b || "Brand C");
        }
      } catch {
        if (active) toast.error("Unable to load competitor comparison.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.company_name]);

  const handleCompareSubmit = (event) => {
    event.preventDefault();
    loadComparison({ b1: yourBrand, b2: compA, b3: compB, p: period });
  };

  const handleImportCompetitor = async (event) => {
    event.preventDefault();
    if (!importBrand.trim() || !importContent.trim() || importing) return;
    setImporting(true);
    try {
      const res = await importCompetitorDataset({
        brand_name: importBrand.trim(),
        content: importContent.trim(),
        record_type: "tweet",
      });
      toast.success(res.message || "Competitor dataset imported!");
      const addedBrand = res.brand || importBrand.trim();
      setImportBrand("");
      setImportContent("");
      setCompA(addedBrand);
      await loadComparison({ b1: yourBrand, b2: addedBrand, b3: compB, p: period });
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Unable to import competitor dataset.");
    } finally {
      setImporting(false);
    }
  };

  const comparison = data?.comparison || [];
  const availableBrands = data?.available_brands || [];

  return (
    <DashboardShell activeItem="Competitor Comparison" user={user}>
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              <Scale size={26} className="text-blue-700" />
              Competitor Comparison
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Compare brands using identical date boundaries and stored datasets (never fabricated).
            </p>
          </div>

          <select
            value={period}
            onChange={(e) => {
              const p = e.target.value;
              setPeriod(p);
              loadComparison({ b1: yourBrand, b2: compA, b3: compB, p });
            }}
            aria-label="Comparison date range"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-400 sm:text-sm"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>
        </section>

        {/* Brand Selector Bar */}
        <form
          onSubmit={handleCompareSubmit}
          className="grid grid-cols-1 items-end gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Your Brand
            </label>
            <input
              type="text"
              list="available-brands-list"
              value={yourBrand}
              onChange={(e) => setYourBrand(e.target.value)}
              placeholder="Your brand name"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Competitor A
            </label>
            <input
              type="text"
              list="available-brands-list"
              value={compA}
              onChange={(e) => setCompA(e.target.value)}
              placeholder="Competitor A"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Competitor B
            </label>
            <input
              type="text"
              list="available-brands-list"
              value={compB}
              onChange={(e) => setCompB(e.target.value)}
              placeholder="Competitor B"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white"
            />
          </div>

          <datalist id="available-brands-list">
            {availableBrands.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>

          <button
            type="submit"
            disabled={loading}
            className="h-[42px] rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50"
          >
            {loading ? "Comparing..." : "Compare Brands"}
          </button>
        </form>

        {/* Row 1: Health Score Bar Chart + Metrics Table */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-5">
            <h2 className="text-base font-semibold text-slate-900">
              Brand Health Score Comparison
            </h2>

            <div className="mt-6 grid grid-cols-3 items-end gap-4 pt-2">
              {comparison.map((item, idx) => (
                <div key={item.brand} className="flex flex-col items-center">
                  <span className="mb-2 text-xs font-bold text-slate-800">
                    {item.health_score}%
                  </span>
                  <div className="flex h-36 w-full items-end justify-center">
                    <div
                      className={`w-14 rounded-t-xl transition-all ${
                        BAR_COLORS[idx % BAR_COLORS.length]
                      }`}
                      style={{
                        height: `${Math.max(item.health_score > 0 ? 14 : 6, item.health_score)}%`,
                      }}
                    />
                  </div>
                  <p className="mt-2.5 truncate text-xs font-semibold text-slate-700">
                    {item.brand}
                  </p>
                  <div className="mt-1 h-4">
                    {item.is_leader && (
                      <Star size={14} className="fill-amber-400 text-amber-400" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 xl:col-span-7">
            <h2 className="text-base font-semibold text-slate-900">
              Metrics & Source Coverage ({data?.period_label || "Last 7 Days"})
            </h2>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-3 pr-4">Brand</th>
                    <th className="py-3 px-3">Health</th>
                    <th className="py-3 px-3">Mentions</th>
                    <th className="py-3 px-3">Positive</th>
                    <th className="py-3 px-3">Negative</th>
                    <th className="py-3 pl-3">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {comparison.map((row) => (
                    <tr key={row.brand}>
                      <td className="py-3.5 pr-4 font-semibold text-slate-900">
                        {row.brand}
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-blue-700">
                        {row.health_score}/100
                      </td>
                      <td className="py-3.5 px-3 text-slate-700">{row.mentions}</td>
                      <td className="py-3.5 px-3 font-semibold text-teal-700">
                        {row.positive_pct}%
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-rose-600">
                        {row.negative_pct}%
                      </td>
                      <td
                        className={`py-3.5 pl-3 text-xs font-semibold ${
                          RISK_TEXT[row.risk_level] || "text-slate-600"
                        }`}
                      >
                        {row.risk_level}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </section>

        {/* Row 2: Customer Satisfaction Trend */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-900">
            {data?.your_brand || yourBrand || "Brand"} Customer Satisfaction Trend
          </h2>
          <DailySentimentTrendChart series={data?.trend_series || []} />
        </section>

        {/* Row 3: Import Competitor Tweets / Reviews */}
        <form
          onSubmit={handleImportCompetitor}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Upload size={18} className="text-blue-700" />
            Import Competitor Tweets / Reviews for Real Comparison
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <input
                type="text"
                value={importBrand}
                onChange={(e) => setImportBrand(e.target.value)}
                placeholder="Competitor brand name (e.g. Acme Rival)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white"
              />
            </div>

            <div className="lg:col-span-8">
              <textarea
                value={importContent}
                onChange={(e) => setImportContent(e.target.value)}
                rows={3}
                placeholder="Paste competitor tweets/comments (one per line)..."
                className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm outline-none focus:border-blue-400 focus:bg-white"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={!importBrand.trim() || !importContent.trim() || importing}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-40"
            >
              <Plus size={16} />
              {importing ? "Analyzing & Importing..." : "Analyze & Add Competitor Dataset"}
            </button>
          </div>
        </form>

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} TweetSense. AI Social Intelligence.
        </footer>
      </main>
    </DashboardShell>
  );
}

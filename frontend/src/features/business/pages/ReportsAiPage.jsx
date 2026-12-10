import { useEffect, useState } from "react";
import {
  Download,
  FileBarChart2,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";

import DashboardShell from "../../dashboard/components/DashboardShell";
import BusinessHeaderControls from "../components/BusinessHeaderControls";
import {
  downloadBusinessReport,
  generateBusinessReport,
  getReportsAndInsights,
  refreshBusinessInsights,
} from "../../../services/businessService";

export default function ReportsAiPage({ user }) {
  const [data, setData] = useState(null);
  const [brand, setBrand] = useState(user?.company_name || "");
  const [period, setPeriod] = useState("7d");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);

  const loadReports = async ({ targetBrand = brand, targetPeriod = period } = {}) => {
    setLoading(true);
    try {
      const res = await getReportsAndInsights({
        brand: targetBrand || undefined,
        period: targetPeriod,
      });
      setData(res);
      if (res.selected_brand && !targetBrand) {
        setBrand(res.selected_brand);
      }
    } catch {
      toast.error("Unable to load reports and insights.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getReportsAndInsights({
          brand: user?.company_name || undefined,
          period: "7d",
        });
        if (active) {
          setData(res);
          if (res.selected_brand) setBrand(res.selected_brand);
        }
      } catch {
        if (active) toast.error("Unable to load reports and insights.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.company_name]);

  const handleRefreshInsights = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await refreshBusinessInsights({
        brand: data?.selected_brand || brand,
        period,
      });
      setData((prev) => (prev ? { ...prev, insights: res } : prev));
      toast.success("AI insights refreshed from stored brand records.");
    } catch {
      toast.error("Unable to refresh AI insights.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleGenerateReport = async () => {
    if (generating) return;
    setGenerating(true);
    try {
      const report = await generateBusinessReport({
        brand: data?.selected_brand || brand,
        period,
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              reports: [report, ...(prev.reports || [])],
            }
          : prev
      );
      toast.success("Report generated and saved to history.");
    } catch {
      toast.error("Unable to generate report.");
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (reportId, format) => {
    try {
      await downloadBusinessReport(reportId, format);
      toast.success(`Downloaded ${format.toUpperCase()} report.`);
    } catch {
      toast.error("Unable to download report.");
    }
  };

  const handlePrintPdf = (report) => {
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) {
      toast.error("Please allow pop-ups to print or save as PDF.");
      return;
    }
    const sent = report.sentiment_summary || {};
    const insights = report.insights || {};
    const topicsHtml = (report.top_topics || [])
      .map(
        (t) =>
          `<li><strong>#${t.rank} ${t.topic}</strong> — ${t.count} mentions (${t.positive_pct}% positive)</li>`
      )
      .join("");
    const recsHtml = (insights.recommendations || [])
      .map((r) => `<li>${r}</li>`)
      .join("");

    win.document.write(`
      <html>
        <head>
          <title>TweetSense Report - ${report.brand}</title>
          <style>
            body { font-family: Inter, Arial, sans-serif; color: #0f172a; padding: 32px; line-height: 1.5; }
            h1 { margin: 0 0 6px; color: #1d4ed8; }
            .meta { color: #475569; font-size: 13px; margin-bottom: 24px; }
            .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
            .card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; }
            .label { font-size: 11px; color: #64748b; text-transform: uppercase; }
            .val { font-size: 20px; font-weight: 700; margin-top: 4px; }
            h2 { font-size: 16px; margin-top: 22px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
          </style>
        </head>
        <body>
          <h1>TweetSense Brand Intelligence Report</h1>
          <div class="meta">Brand: <strong>${report.brand}</strong> · Period: ${report.period_label} · Generated: ${new Date(report.created_at).toLocaleString()}</div>
          <div class="grid">
            <div class="card"><div class="label">Health Score</div><div class="val">${report.health_score}/100</div></div>
            <div class="card"><div class="label">Total Records</div><div class="val">${report.total_records}</div></div>
            <div class="card"><div class="label">Positive</div><div class="val">${sent.positive_pct ?? 0}%</div></div>
            <div class="card"><div class="label">Risk Level</div><div class="val">${report.risk_level}</div></div>
          </div>
          <h2>Executive Summary</h2>
          <p>${insights.summary || ""}</p>
          <h2>Top Trending Topics</h2>
          <ul>${topicsHtml || "<li>No topics recorded.</li>"}</ul>
          <h2>Recommendations</h2>
          <ul>${recsHtml || "<li>No recommendations generated.</li>"}</ul>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  const insights = data?.insights;
  const reports = data?.reports || [];

  return (
    <DashboardShell activeItem="Reports & AI" user={user}>
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              <FileBarChart2 size={26} className="text-blue-700" />
              Reports & AI
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              AI-powered business insights and downloadable PDF, CSV & Excel reports for{" "}
              {data?.selected_brand || brand || "your brand"}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <BusinessHeaderControls
              brands={data?.brands || []}
              selectedBrand={data?.selected_brand || brand}
              onBrandChange={(b) => {
                setBrand(b);
                loadReports({ targetBrand: b });
              }}
              period={period}
              onPeriodChange={(p) => {
                setPeriod(p);
                loadReports({ targetPeriod: p });
              }}
            />

            <button
              type="button"
              onClick={handleRefreshInsights}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
            >
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
              Refresh Insights
            </button>

            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={generating}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-50 sm:text-sm"
            >
              <Download size={15} />
              {generating ? "Generating..." : `Generate Report (${period})`}
            </button>
          </div>
        </section>

        {/* Card 1: AI Insights & Recommendations */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Sparkles size={18} className="text-blue-700" />
              AI Insights & Recommendations
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Powered by TweetSense AI
            </span>
          </div>

          {loading ? (
            <div className="mt-4 h-28 animate-pulse rounded-xl bg-slate-100" />
          ) : !insights ? (
            <p className="mt-4 text-sm text-slate-500">
              Click &ldquo;Refresh Insights&rdquo; to generate recommendations from your stored brand records.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 text-sm leading-6 text-slate-800">
                {insights.summary}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-teal-700">
                    Key Strengths
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-5 text-slate-700">
                    {(insights.strengths || []).map((s, idx) => (
                      <li key={idx}>• {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-rose-600">
                    Risk Signals
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-5 text-slate-700">
                    {(insights.risks || []).map((r, idx) => (
                      <li key={idx}>• {r}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Recommended Actions
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-5 text-slate-700">
                    {(insights.recommendations || []).map((rec, idx) => (
                      <li key={idx}>• {rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Card 2: Generated Reports History */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Generated Reports History
          </h2>

          {reports.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              No reports generated yet. Click &ldquo;Generate Report&rdquo; above.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {reports.map((rep) => (
                <article
                  key={rep.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {rep.brand} — {rep.period_label}
                      </span>
                      <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                        Health: {rep.health_score}/100
                      </span>
                      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        {rep.risk_level}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {rep.total_records} records · Positive: {rep.sentiment_summary?.positive_pct ?? 0}%
                      {" "}· Negative: {rep.sentiment_summary?.negative_pct ?? 0}% ·{" "}
                      {new Date(rep.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownload(rep.id, "csv")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                    >
                      <Download size={14} />
                      CSV
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownload(rep.id, "xls")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-teal-700"
                    >
                      <FileSpreadsheet size={14} />
                      Excel
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePrintPdf(rep)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                    >
                      <Printer size={14} />
                      PDF
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} TweetSense. AI Social Intelligence.
        </footer>
      </main>
    </DashboardShell>
  );
}

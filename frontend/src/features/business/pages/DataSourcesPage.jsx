import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Plus,
  Sparkles,
  Upload,
} from "lucide-react";
import toast from "react-hot-toast";

import DashboardShell from "../../dashboard/components/DashboardShell";
import {
  getDataSources,
  importBrandRecords,
  loadDemoDataset,
  uploadBrandCsv,
} from "../../../services/businessService";

export default function DataSourcesPage({ user }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [brandName, setBrandName] = useState(user?.company_name || "My Brand");
  const [recordType, setRecordType] = useState("tweet");
  const [content, setContent] = useState("");
  const [importing, setImporting] = useState(false);
  const [uploadingCsv, setUploadingCsv] = useState(false);

  const fileInputRef = useRef(null);

  const loadSources = async () => {
    setLoading(true);
    try {
      const res = await getDataSources();
      setData(res);
      if (res.default_brand && !brandName) {
        setBrandName(res.default_brand);
      }
    } catch {
      toast.error("Unable to load data sources.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getDataSources();
        if (active) {
          setData(res);
          if (res.default_brand) setBrandName(res.default_brand);
        }
      } catch {
        if (active) toast.error("Unable to load data sources.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLoadDemo = async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      const res = await loadDemoDataset();
      toast.success(res.message || "Sample brand mentions loaded!");
      await loadSources();
    } catch {
      toast.error("Unable to load sample brand mentions.");
    } finally {
      setSeeding(false);
    }
  };

  const handleManualImport = async (event) => {
    event.preventDefault();
    if (!brandName.trim() || !content.trim() || importing) return;
    setImporting(true);
    try {
      const res = await importBrandRecords({
        brand: brandName.trim(),
        record_type: recordType,
        content: content.trim(),
      });
      toast.success(res.message || "Records imported into brand monitoring.");
      setContent("");
      await loadSources();
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Unable to import records.");
    } finally {
      setImporting(false);
    }
  };

  const handleCsvUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please select a .csv file.");
      event.target.value = "";
      return;
    }
    setUploadingCsv(true);
    try {
      const res = await uploadBrandCsv({
        file,
        brand: brandName.trim() || data?.default_brand || "My Brand",
        recordType,
      });
      toast.success(res.message || "CSV imported into brand monitoring.");
      await loadSources();
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(typeof detail === "string" ? detail : "Unable to import CSV.");
    } finally {
      setUploadingCsv(false);
      event.target.value = "";
    }
  };

  const sources = data?.sources || [];
  const counts = data?.brand_source_counts || [];

  return (
    <DashboardShell activeItem="Data Sources" user={user}>
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">
        {/* Header */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              <Database size={26} className="text-blue-700" />
              Data Sources
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Import CSV datasets, submit brand mentions manually, or inspect connected source status.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLoadDemo}
            disabled={seeding}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50 sm:text-sm"
          >
            <Sparkles size={16} />
            {seeding ? "Loading..." : "Load Sample Brand Mentions"}
          </button>
        </section>

        {/* 2x2 Connected Sources Grid */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {loading
            ? [1, 2, 3, 4].map((n) => (
                <div key={n} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              ))
            : sources.map((src) => {
                const isConnected = src.status === "Connected";
                return (
                  <article
                    key={src.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                          {src.title}
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                          Type: {src.type} · Records: {src.records} · Last sync: {src.last_sync}
                        </p>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold ${
                          isConnected ? "text-teal-700" : "text-amber-600"
                        }`}
                      >
                        {isConnected ? (
                          <CheckCircle2 size={15} />
                        ) : (
                          <AlertTriangle size={15} />
                        )}
                        {src.status}
                      </span>
                    </div>

                    {src.note && (
                      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-800">
                        {src.note}
                      </div>
                    )}
                  </article>
                );
              })}
        </section>

        {/* Import Tweets / Comments into Brand Monitoring */}
        <form
          onSubmit={handleManualImport}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">
              Import Tweets / Comments into Brand Monitoring
            </h2>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100">
              <Upload size={15} />
              {uploadingCsv ? "Uploading CSV..." : "Upload CSV File"}
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvUpload}
                disabled={uploadingCsv}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                Brand / Product Name
              </label>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="Enter brand or product name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                Record Source Type
              </label>
              <select
                value={recordType}
                onChange={(e) => setRecordType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-400 focus:bg-white"
              >
                <option value="tweet">Tweet</option>
                <option value="comment">Comment</option>
                <option value="review">Review</option>
              </select>
            </div>
          </div>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            placeholder="Paste one tweet or customer comment per line..."
            className="mt-4 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm outline-none focus:border-blue-400 focus:bg-white"
          />

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={!brandName.trim() || !content.trim() || importing}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-40"
            >
              <Plus size={16} />
              {importing ? "Analyzing & Importing..." : "Analyze & Import Records"}
            </button>
          </div>
        </form>

        {/* Stored Record Counts by Brand & Source */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Stored Record Counts by Brand & Source
          </h2>

          {counts.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              No stored brand records yet. Load sample mentions or import records above.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {counts.map((item) => (
                <div
                  key={`${item.brand}-${item.source_type}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs"
                >
                  <span className="font-semibold text-slate-800">
                    {item.brand} ({item.source_type})
                  </span>
                  <span className="font-bold text-blue-700">{item.count}</span>
                </div>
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


import { useRef, useState } from "react";
import {
  Sparkles,
  Upload,
  FileSpreadsheet,
  X,
  ChartColumn,
} from "lucide-react";
import toast from "react-hot-toast";

const MAX_CHARACTERS = 25000;

const SAMPLE_COMMENTS = `The product quality is excellent and delivery was very fast.
Customer support was helpful and resolved my issue quickly.
The battery life is disappointing and does not last long.
Great product overall, but the price is too high.
The design is beautiful and performance is smooth.`;

export default function MultipleCommentsForm({
  onAnalyze,
  isSubmitting = false,
  isBusiness = false,
}) {
  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [isReading, setIsReading] = useState(false);
  const [includeInBrand, setIncludeInBrand] = useState(false);

  const fileInputRef = useRef(null);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Please upload a CSV file.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("CSV file must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    try {
      setIsReading(true);

      const fileContent = await file.text();

      if (!fileContent.trim()) {
        toast.error("The uploaded CSV file is empty.");
        return;
      }

      if (fileContent.length > MAX_CHARACTERS) {
        toast.error("CSV content exceeds the 25,000 character limit.");
        return;
      }

      setContent(fileContent);
      setSelectedFile(file);

      toast.success("CSV file loaded successfully.");
    } catch {
      toast.error("Unable to read the CSV file.");
    } finally {
      setIsReading(false);
      event.target.value = "";
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    setContent("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if ((!content.trim() && !selectedFile) || isSubmitting) return;

    onAnalyze?.({ content: content.trim(), file: selectedFile, includeInBrand });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {/* CSV Upload */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <ChartColumn size={19} />
          </div>

          <h2 className="text-sm font-semibold text-slate-900">
            Analyze Multiple Comments
          </h2>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100">
          <Upload size={16} />
          {isReading ? "Reading CSV..." : "Upload CSV File"}

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileUpload}
            disabled={isReading}
            className="hidden"
          />
        </label>
      </div>

      {/* Selected File */}
      {selectedFile && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-teal-100 bg-teal-50 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <FileSpreadsheet
              size={20}
              className="shrink-0 text-teal-700"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                {selectedFile.name}
              </p>

              <p className="text-xs text-slate-500">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRemoveFile}
            aria-label="Remove CSV file"
            className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-rose-600"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Comments Input */}
      <textarea
        value={content}
        onChange={(event) => {
          setContent(event.target.value);
          setSelectedFile(null);
        }}
        maxLength={MAX_CHARACTERS}
        rows={7}
        placeholder="Paste multiple comments (one per line) or upload a CSV file below..."
        aria-label="Enter multiple comments for sentiment analysis"
        className="min-h-48 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
      />

      {/* Character Counter */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          {content.length.toLocaleString()} / 25,000 characters
        </p>

        <div className="flex items-center gap-3">
          {content.length > 0 && (
            <button
              type="button"
              onClick={handleRemoveFile}
              className="text-xs font-medium text-slate-500 hover:text-rose-600"
            >
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setContent(SAMPLE_COMMENTS);
              setSelectedFile(null);
            }}
            className="text-xs font-semibold text-blue-700 hover:text-blue-800"
          >
            Load Sample Comments
          </button>
        </div>
      </div>

      {/* Analyze */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {isBusiness ? (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={includeInBrand}
              onChange={(e) => setIncludeInBrand(e.target.checked)}
              className="h-4 w-4 rounded accent-blue-700"
            />
            Include this feedback in Business Brand Analytics
          </label>
        ) : (
          <span />
        )}

        <button
          type="submit"
          disabled={(!content.trim() && !selectedFile) || isReading || isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-700/15 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
        >
          <Sparkles size={17} />
          {isSubmitting ? "Analyzing..." : "Analyze Sentiment"}
        </button>
      </div>
    </form>
  );
}

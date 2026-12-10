
import { useState } from "react";
import { Sparkles, MessageSquareText } from "lucide-react";

const MAX_CHARACTERS = 25000;

const SAMPLE_POST =
  "I recently tried this new smartphone and I am genuinely impressed with its performance. The camera quality is excellent, the battery lasts all day, and the display is beautiful. However, the phone gets slightly warm during heavy gaming, and the price is a little higher than expected. Overall, I am happy with the purchase.";

export default function SinglePostForm({
  onAnalyze,
  isSubmitting = false,
  isBusiness = false,
}) {
  const [content, setContent] = useState("");
  const [includeInBrand, setIncludeInBrand] = useState(false);

  const handleSample = () => {
    setContent(SAMPLE_POST);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!content.trim() || isSubmitting) return;

    if (isBusiness) {
      onAnalyze?.({ content: content.trim(), includeInBrand });
    } else {
      onAnalyze?.(content.trim());
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {/* Form Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <MessageSquareText size={19} />
          </div>

          <h2 className="text-sm font-semibold text-slate-900">
            Analyze Single Post
          </h2>
        </div>

        <button
          type="button"
          onClick={handleSample}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
        >
          <Sparkles size={15} />
          Load Sample Mixed Review
        </button>
      </div>

      {/* Text Input */}
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        maxLength={MAX_CHARACTERS}
        rows={6}
        placeholder="Paste a tweet, comment, or short customer opinion..."
        aria-label="Enter a tweet or short post for sentiment analysis"
        className="min-h-48 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
      />

      {/* Character Counter & Business Option */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <p className="text-xs text-slate-500">
            {content.length.toLocaleString()} / 25,000 characters
          </p>

          {content.length > 0 && (
            <button
              type="button"
              onClick={() => setContent("")}
              className="text-xs font-medium text-slate-500 hover:text-rose-600"
            >
              Clear text
            </button>
          )}
        </div>

        {isBusiness && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={includeInBrand}
              onChange={(e) => setIncludeInBrand(e.target.checked)}
              className="h-4 w-4 rounded accent-blue-700"
            />
            Include this feedback in Business Brand Analytics
          </label>
        )}
      </div>

      {/* Submit */}
      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          disabled={!content.trim() || isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-700/15 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
        >
          <Sparkles size={17} />
          {isSubmitting ? "Analyzing..." : "Analyze Sentiment"}
        </button>
      </div>
    </form>
  );
}

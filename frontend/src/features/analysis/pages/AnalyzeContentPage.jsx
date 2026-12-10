import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { BrainCircuit } from "lucide-react";

import DashboardShell from "../../dashboard/components/DashboardShell";
import AnalysisModeSelector from "../components/AnalysisModeSelector";
import SinglePostForm from "../components/SinglePostForm";
import LongPostForm from "../components/LongPostForm";
import MultipleCommentsForm from "../components/MultipleCommentsForm";
import AnalysisResultPanel from "../components/AnalysisResultPanel";
import {
  analyzeLongPost,
  analyzeMultipleComments,
  analyzeSinglePost,
  uploadMultipleCsv,
} from "../../../services/analysisService";

const analysisModes = {
  single: {
    title: "Analyze Tweet",
    activeItem: "Analyze Tweet",
    route: "/analyze-tweet",
  },
  long: {
    title: "Analyze Long Post",
    activeItem: "Analyze Long Post",
    route: "/analyze-long-post",
  },
  multiple: {
    title: "Analyze Multiple Comments",
    activeItem: "Analyze Multiple Comments",
    route: "/analyze-comments",
  },
};

export default function AnalyzeContentPage({ user, mode = "single", unified = false }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isBusiness = user?.account_type === "business";

  const effectiveMode =
    unified && analysisModes[searchParams.get("mode")]
      ? searchParams.get("mode")
      : mode;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const currentMode = analysisModes[effectiveMode] || analysisModes.single;

  const handleModeSwitch = (targetMode) => {
    const target = analysisModes[targetMode];
    if (!target) return;
    setResult(null);
    if (unified || isBusiness) {
      setSearchParams({ mode: targetMode });
      if (!unified) navigate(`/analyze-content?mode=${targetMode}`);
      return;
    }
    navigate(target.route);
  };

  const handleAnalyze = async (input) => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    const isObj = input && typeof input === "object";
    const text = isObj ? input.content || "" : input;
    const includeInBrand = isBusiness && isObj ? Boolean(input.includeInBrand) : false;

    try {
      let data;
      if (effectiveMode === "single") {
        data = await analyzeSinglePost({
          content: text,
          include_in_brand_analytics: includeInBrand,
        });
      } else if (effectiveMode === "long") {
        data = await analyzeLongPost({
          content: text,
          include_in_brand_analytics: includeInBrand,
        });
      } else if (isObj && input.file) {
        data = await uploadMultipleCsv(input.file, undefined, {
          includeInBrandAnalytics: includeInBrand,
        });
      } else {
        data = await analyzeMultipleComments({
          content: text,
          include_in_brand_analytics: includeInBrand,
        });
      }

      setResult(data);
      toast.success(
        includeInBrand
          ? "Analysis completed and added to Business Brand Analytics!"
          : "Sentiment analysis completed and saved!"
      );
    } catch (error) {
      const detail = error.response?.data?.detail;
      toast.error(
        typeof detail === "string"
          ? detail
          : "Unable to complete analysis. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardShell
      activeItem={isBusiness ? "Analyze Content" : currentMode.activeItem}
      user={user}
    >
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">
        {/* Page Heading */}
        <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            {!isBusiness && (
              <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
                <BrainCircuit size={18} />
                TWEETSENSE ANALYSIS
              </div>
            )}

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {isBusiness ? "Analyze Content" : currentMode.title}
            </h1>

            {isBusiness && (
              <p className="mt-1 text-sm text-slate-500">
                Unified TweetSense Sentiment Engine · Aspect-Based Sentiment · Opinion X-Ray
              </p>
            )}
          </div>

          <AnalysisModeSelector
            activeMode={effectiveMode}
            onSelect={handleModeSwitch}
          />
        </section>

        {/* Dynamic Analysis Form */}
        {effectiveMode === "single" && (
          <SinglePostForm
            onAnalyze={handleAnalyze}
            isSubmitting={isSubmitting}
            isBusiness={isBusiness}
          />
        )}

        {effectiveMode === "long" && (
          <LongPostForm
            onAnalyze={handleAnalyze}
            isSubmitting={isSubmitting}
            isBusiness={isBusiness}
          />
        )}

        {effectiveMode === "multiple" && (
          <MultipleCommentsForm
            onAnalyze={handleAnalyze}
            isSubmitting={isSubmitting}
            isBusiness={isBusiness}
          />
        )}

        {/* Live Analysis Results */}
        {result && <AnalysisResultPanel analysis={result} />}

        {/* Information */}
        <section className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
          <BrainCircuit size={19} className="mt-0.5 shrink-0 text-blue-700" />

          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              AI-Powered Sentiment Intelligence
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-600">
              {effectiveMode === "single" &&
                "Analyze individual tweets, comments and short customer opinions to identify sentiment, emotions, and key signals."}

              {effectiveMode === "long" &&
                "Analyze lengthy reviews and multi-paragraph feedback with paragraph breakdowns, aspect tables, and Opinion X-Ray."}

              {effectiveMode === "multiple" &&
                "Analyze multiple customer comments together using text input or CSV upload for aggregate sentiment insights."}
            </p>
          </div>
        </section>
      </main>
    </DashboardShell>
  );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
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

export default function AnalyzeContentPage({ user, mode = "single" }) {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const currentMode = analysisModes[mode] || analysisModes.single;

  const handleModeSwitch = (targetMode) => {
    const target = analysisModes[targetMode];
    if (target) {
      setResult(null);
      navigate(target.route);
    }
  };

  const handleAnalyze = async (input) => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      let data;
      if (mode === "single") {
        data = await analyzeSinglePost({ content: input });
      } else if (mode === "long") {
        data = await analyzeLongPost({ content: input });
      } else if (input && typeof input === "object" && input.file) {
        data = await uploadMultipleCsv(input.file);
      } else {
        const text = typeof input === "string" ? input : input?.content || "";
        data = await analyzeMultipleComments({ content: text });
      }

      setResult(data);
      toast.success("Sentiment analysis completed and saved!");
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
    <DashboardShell activeItem={currentMode.activeItem} user={user}>
      <main className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-5 md:p-8">
        {/* Page Heading */}
        <section className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-700">
              <BrainCircuit size={18} />
              TWEETSENSE ANALYSIS
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {currentMode.title}
            </h1>
          </div>

          <AnalysisModeSelector activeMode={mode} onSelect={handleModeSwitch} />
        </section>

        {/* Dynamic Analysis Form */}
        {mode === "single" && (
          <SinglePostForm onAnalyze={handleAnalyze} isSubmitting={isSubmitting} />
        )}

        {mode === "long" && (
          <LongPostForm onAnalyze={handleAnalyze} isSubmitting={isSubmitting} />
        )}

        {mode === "multiple" && (
          <MultipleCommentsForm
            onAnalyze={handleAnalyze}
            isSubmitting={isSubmitting}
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
              {mode === "single" &&
                "Analyze individual tweets, comments and short customer opinions to identify sentiment, emotions, and key signals."}

              {mode === "long" &&
                "Analyze lengthy reviews and multi-paragraph feedback with paragraph breakdowns, aspect tables, and Opinion X-Ray."}

              {mode === "multiple" &&
                "Analyze multiple customer comments together using text input or CSV upload for aggregate sentiment insights."}
            </p>
          </div>
        </section>
      </main>
    </DashboardShell>
  );
}

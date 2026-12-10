
export const overviewStats = [
  {
    title: "Total Personal Analyses",
    value: "2",
    type: "total",
    icon: "history",
  },
  {
    title: "Positive Sentiment",
    value: "50%",
    type: "positive",
    icon: "smile",
  },
  {
    title: "Negative Sentiment",
    value: "0%",
    type: "negative",
    icon: "alert",
  },
  {
    title: "Mixed Sentiment",
    value: "1",
    type: "mixed",
    icon: "circle-check",
  },
];

export const quickActions = [
  {
    title: "Analyze Single Post",
    description:
      "Paste a tweet or short comment for instant polarity, emotion, and keyword analysis.",
    icon: "message",
    path: "/analyze-tweet",
  },
  {
    title: "Analyze Long Post",
    description:
      "Analyze lengthy reviews paragraph-by-paragraph with aspect tables and Opinion X-Ray.",
    icon: "layers",
    path: "/analyze-long-post",
  },
  {
    title: "Analyze Multiple Comments",
    description:
      "Paste multiple comments or upload CSV files for aggregate stats and filtering.",
    icon: "chart",
    path: "/analyze-comments",
  },
];

export const sentimentData = [
  { label: "Positive", value: 50, color: "#10b981" },
  { label: "Negative", value: 0, color: "#f43f5e" },
  { label: "Neutral", value: 0, color: "#818cf8" },
  { label: "Mixed", value: 50, color: "#f59e0b" },
];

export const emotionData = [
  { label: "Happy", emoji: "😊", value: 14, color: "#10b981" },
  { label: "Angry", emoji: "😠", value: 0, color: "#ec4899" },
  { label: "Excited", emoji: "🤩", value: 14, color: "#f59e0b" },
  { label: "Sad", emoji: "😟", value: 14, color: "#0ea5e9" },
  { label: "Fear", emoji: "😨", value: 0, color: "#a855f7" },
  { label: "Other", emoji: "😐", value: 57, color: "#94a3b8" },
];

export const recentAnalyses = [
  {
    id: 1,
    title: "SaaS Product Launch Tweet",
    type: "single_post",
    date: "12/8/2026, 5:45:00 PM",
    sentiment: "POSITIVE",
  },
  {
    id: 2,
    title: "Smartphone Review Analysis",
    type: "long_post",
    date: "12/7/2026, 5:45:00 PM",
    sentiment: "MIXED",
  },
];

export const personalInsights = [
  "You have completed 2 personal sentiment analyses.",
  "1 of your analyzed posts contained mixed positive and negative aspects.",
  "Positive sentiment leads your personal history at 50%.",
];


export const initialHistoryData = [
  {
    id: "preview-1",
    title: "SaaS Product Launch Tweet",
    type: "single_post",
    source: "Manual Submission",
    sentiment: "POSITIVE",
    date: "2026-12-08",
    time: "5:45 PM",
    content:
      "Just tried the new workflow builder and the speed is incredible! Super intuitive interface.",
  },
  {
    id: "preview-2",
    title: "Smartphone Review Analysis",
    type: "long_post",
    source: "Manual Submission",
    sentiment: "MIXED",
    date: "2026-12-07",
    time: "5:45 PM",
    content:
      "I purchased this phone last week. The camera quality is excellent and the display is beautiful. However, the battery drains very quickly. Customer support did not respond properly. Overall, I like the phone but I am disappointed with the service.",
  },
  {
    id: "preview-3",
    title: "Customer Feedback Collection",
    type: "multiple_comments",
    source: "CSV Upload",
    sentiment: "NEGATIVE",
    date: "2026-12-06",
    time: "11:30 AM",
    content:
      "Several customers reported delivery delays and poor support experiences.",
  },
];

export const sentimentOptions = [
  { label: "All Sentiments", value: "all" },
  { label: "Positive", value: "POSITIVE" },
  { label: "Negative", value: "NEGATIVE" },
  { label: "Neutral", value: "NEUTRAL" },
  { label: "Mixed", value: "MIXED" },
];

export const sourceOptions = [
  { label: "All Sources", value: "all" },
  { label: "Single Post", value: "single_post" },
  { label: "Long Post", value: "long_post" },
  { label: "Multiple Comments", value: "multiple_comments" },
];

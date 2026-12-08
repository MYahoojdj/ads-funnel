export const funnelLanguages = [
  { value: "en", label: "English" },
  { value: "ur", label: "Urdu · اردو", lang: "ur" },
] as const;

export const funnelStatuses = {
  draft: { value: "draft", label: "Draft" },
  live: { value: "live", label: "Live" },
  paused: { value: "paused", label: "Paused" },
} as const;

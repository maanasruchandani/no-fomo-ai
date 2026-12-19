export const API_URL = (import.meta.env.VITE_API_URL || "https://no-fomo-ai.onrender.com").replace(/\/$/, "");

export const PLATFORMS = ["Instagram", "YouTube", "Reddit"];
export const UNITS = ["hours", "days", "weeks"];

export const STAGES = {
  Emerging: { color: "#bf5af2", blurb: "Early and accelerating" },
  Trending: { color: "#30d158", blurb: "Strong momentum" },
  Peaking: { color: "#ff9f0a", blurb: "Growth levelling off" },
  Declining: { color: "#ff453a", blurb: "Interest fading" },
};
export const STAGE_ORDER = ["Emerging", "Trending", "Peaking", "Declining"];

export const EXAMPLES = [
  { label: "Fresh spike", platform: "Reddit", topic: "Fermented hot sauce", current: "320", previous: "45", mentions: "12", period: "6", unit: "hours" },
  { label: "Rising reel", platform: "Instagram", topic: "Provence lavender aesthetics", current: "45,200", previous: "12,500", mentions: "8,900", period: "48", unit: "hours" },
  { label: "Slowing video", platform: "YouTube", topic: "Retro tech reviews", current: "850,000", previous: "820,000", mentions: "12,000", period: "1", unit: "days" },
  { label: "Huge but flat", platform: "YouTube", topic: "90s pop revival", current: "2,100,000", previous: "2,050,000", mentions: "115,000", period: "1", unit: "days" },
];

export const toNum = (s) => Number(String(s).replace(/,/g, ""));

export const fmtInput = (s) => {
  const clean = String(s).replace(/[^\d.]/g, "");
  if (!clean) return "";
  const [i, d] = clean.split(".");
  return Number(i).toLocaleString("en-US") + (d !== undefined ? "." + d : "");
};

export const fmtCompact = (n) =>
  Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export const ease = [0.22, 1, 0.36, 1];

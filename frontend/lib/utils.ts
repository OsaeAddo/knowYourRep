import type { OfficialSummary } from "@/types";

// Deterministic avatar colour from name initials
const AVATAR_PALETTES = [
  { bg: "#fef3c7", text: "#92400e" }, // amber
  { bg: "#dcfce7", text: "#166534" }, // green
  { bg: "#dbeafe", text: "#1e40af" }, // blue
  { bg: "#fce7f3", text: "#9d174d" }, // pink
  { bg: "#ede9fe", text: "#5b21b6" }, // purple
  { bg: "#ffedd5", text: "#9a3412" }, // orange
  { bg: "#cffafe", text: "#155e75" }, // cyan
  { bg: "#f0fdf4", text: "#15803d" }, // forest
];

export function getAvatarPalette(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Prof\.|Hajia|Alhaji|Nana)\s+/i, "")
    .split(" ")
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Score display
export function formatScore(score: number | null): string {
  if (score === null) return "—";
  return score.toFixed(1);
}

export function scoreToGrade(score: number | null): {
  grade: string;
  colour: string;
} {
  if (score === null) return { grade: "N/A", colour: "#8a8070" };
  if (score >= 4.5) return { grade: "A", colour: "#16a34a" };
  if (score >= 3.5) return { grade: "B", colour: "#65a30d" };
  if (score >= 2.5) return { grade: "C", colour: "#d97706" };
  if (score >= 1.5) return { grade: "D", colour: "#dc2626" };
  return { grade: "F", colour: "#9f1239" };
}

export function scoreBarWidth(score: number | null): string {
  if (score === null) return "0%";
  return `${(score / 5) * 100}%`;
}

export function scoreBarColour(score: number | null): string {
  if (score === null) return "#e2ddd5";
  if (score >= 4) return "#16a34a";
  if (score >= 3) return "#d97706";
  return "#e11d48";
}

// Assembly type badge
export function assemblyTypeShort(
  type: OfficialSummary["assembly_type"],
): string {
  return { Metropolitan: "Metro", Municipal: "Municipal", District: "District" }[type];
}

export function assemblyTypeBadgeStyle(
  type: OfficialSummary["assembly_type"],
): { bg: string; text: string } {
  return {
    Metropolitan: { bg: "#fef3c7", text: "#92400e" },
    Municipal:    { bg: "#dcfce7", text: "#166534" },
    District:     { bg: "#dbeafe", text: "#1e40af" },
  }[type];
}

// Date formatting
export function formatDate(dateStr: string | null): string {
  if (!dateStr) return "Unknown";
  // If it's just a year string like "2025"
  if (/^\d{4}$/.test(dateStr)) return dateStr;
  try {
    return new Intl.DateTimeFormat("en-GH", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}

// Pluralise
export function plural(n: number, word: string): string {
  return `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;
}

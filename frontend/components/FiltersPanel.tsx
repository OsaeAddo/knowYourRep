"use client";

import type { AssemblyType, SortBy } from "@/types";

interface Props {
  regions: string[];
  region: string;
  assemblyType: AssemblyType;
  sortBy: SortBy;
  onRegionChange: (v: string) => void;
  onTypeChange: (v: AssemblyType) => void;
  onSortChange: (v: SortBy) => void;
  totalResults: number;
}

const ASSEMBLY_TYPES: { value: AssemblyType; label: string }[] = [
  { value: "",             label: "All types" },
  { value: "Metropolitan", label: "Metropolitan" },
  { value: "Municipal",    label: "Municipal" },
  { value: "District",     label: "District" },
];

const SORT_OPTIONS: { value: SortBy; label: string }[] = [
  { value: "name",         label: "Name (A–Z)" },
  { value: "rating",       label: "Highest rated" },
  { value: "rating_count", label: "Most rated" },
];

export default function FiltersPanel({
  regions, region, assemblyType, sortBy,
  onRegionChange, onTypeChange, onSortChange,
  totalResults,
}: Props) {
  return (
    <aside
      style={{
        width: 220,
        flexShrink: 0,
        position: "sticky",
        top: 80,
        alignSelf: "flex-start",
      }}
    >
      {/* Result count */}
      <div style={{ marginBottom: 20 }}>
        <span
          style={{
            fontFamily: "DM Serif Display, serif",
            fontSize: 28,
            color: "var(--ink-900)",
            display: "block",
            lineHeight: 1,
          }}
        >
          {totalResults}
        </span>
        <span style={{ fontSize: 13, color: "var(--ink-500)" }}>officials found</span>
      </div>

      {/* Region */}
      <FilterSection label="Region">
        <select
          className="select"
          value={region}
          onChange={e => onRegionChange(e.target.value)}
        >
          <option value="">All regions</option>
          {regions.map(r => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </FilterSection>

      {/* Assembly type */}
      <FilterSection label="Assembly type">
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {ASSEMBLY_TYPES.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onTypeChange(opt.value)}
              style={{
                textAlign: "left",
                padding: "7px 10px",
                borderRadius: 6,
                border: "none",
                cursor: "pointer",
                fontSize: 13,
                fontFamily: "inherit",
                fontWeight: assemblyType === opt.value ? 500 : 400,
                background: assemblyType === opt.value ? "var(--ink-100)" : "transparent",
                color: assemblyType === opt.value ? "var(--ink-900)" : "var(--ink-500)",
                transition: "background 0.1s, color 0.1s",
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* Sort */}
      <FilterSection label="Sort by">
        <select
          className="select"
          value={sortBy}
          onChange={e => onSortChange(e.target.value as SortBy)}
        >
          {SORT_OPTIONS.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </FilterSection>
    </aside>
  );
}

function FilterSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <p
        style={{
          fontSize: 10,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.08em",
          color: "var(--ink-400)",
          margin: "0 0 8px",
        }}
      >
        {label}
      </p>
      {children}
    </div>
  );
}

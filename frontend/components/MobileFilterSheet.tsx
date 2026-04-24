"use client";

import { useEffect } from "react";
import type { AssemblyType, SortBy } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  regions: string[];
  region: string;
  assemblyType: AssemblyType;
  sortBy: SortBy;
  totalResults: number;
  onRegionChange: (v: string) => void;
  onTypeChange: (v: AssemblyType) => void;
  onSortChange: (v: SortBy) => void;
  onClearAll: () => void;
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

export default function MobileFilterSheet({
  open, onClose,
  regions, region, assemblyType, sortBy, totalResults,
  onRegionChange, onTypeChange, onSortChange, onClearAll,
}: Props) {
  // Body scroll lock
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  const hasFilters = !!(region || assemblyType);

  return (
    <>
      {/* Overlay */}
      <div
        className="filter-sheet-overlay"
        style={{ display: "block" }}
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="filter-sheet">
        {/* Handle */}
        <div className="filter-sheet-handle" />

        {/* Header */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
          paddingBottom: 16,
          borderBottom: "1px solid var(--ink-100)",
        }}>
          <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 18, color: "var(--ink-900)" }}>
            Filter & Sort
          </span>
          {hasFilters && (
            <button
              onClick={() => { onClearAll(); }}
              style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "var(--crimson)", fontFamily: "inherit" }}
            >
              Clear all
            </button>
          )}
        </div>

        {/* Region */}
        <SheetSection label="Region">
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
        </SheetSection>

        {/* Assembly type */}
        <SheetSection label="Assembly type">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {ASSEMBLY_TYPES.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onTypeChange(opt.value)}
                style={{
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: assemblyType === opt.value
                    ? "2px solid var(--ink-800)"
                    : "1.5px solid var(--ink-200)",
                  background: assemblyType === opt.value ? "var(--ink-800)" : "#fff",
                  color: assemblyType === opt.value ? "#fff" : "var(--ink-600)",
                  fontSize: 13,
                  fontFamily: "inherit",
                  fontWeight: 500,
                  cursor: "pointer",
                  transition: "all 0.12s",
                  textAlign: "center",
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </SheetSection>

        {/* Sort */}
        <SheetSection label="Sort by">
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {SORT_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onSortChange(opt.value)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "none",
                  background: sortBy === opt.value ? "var(--ink-100)" : "transparent",
                  color: sortBy === opt.value ? "var(--ink-900)" : "var(--ink-600)",
                  fontSize: 14,
                  fontFamily: "inherit",
                  fontWeight: sortBy === opt.value ? 500 : 400,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                {opt.label}
                {sortBy === opt.value && (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M2.5 7l3.5 3.5 5.5-6" stroke="var(--forest)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </SheetSection>

        {/* Apply button */}
        <button
          className="btn-primary"
          onClick={onClose}
          style={{ width: "100%", justifyContent: "center", padding: "13px", fontSize: 15, marginTop: 8 }}
        >
          Show {totalResults} official{totalResults !== 1 ? "s" : ""}
        </button>
      </div>
    </>
  );
}

function SheetSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <p style={{
        fontSize: 11, fontWeight: 600, textTransform: "uppercase",
        letterSpacing: "0.08em", color: "var(--ink-400)", margin: "0 0 10px",
      }}>
        {label}
      </p>
      {children}
    </div>
  );
}

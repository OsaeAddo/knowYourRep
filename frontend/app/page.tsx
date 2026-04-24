"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import type { AssemblyType, OfficialSummary, SortBy, StatsOut } from "@/types";
import { fetchOfficials, fetchRegions, fetchStats } from "@/lib/api";
import OfficialCard from "@/components/OfficialCard";
import FiltersPanel from "@/components/FiltersPanel";
import MobileFilterSheet from "@/components/MobileFilterSheet";
import Pagination from "@/components/Pagination";
import StatsBar from "@/components/StatsBar";
import { CardSkeleton } from "@/components/Skeletons";

const PAGE_SIZE = 20;

export default function HomePage() {
  const [officials, setOfficials] = useState<OfficialSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [regions, setRegions] = useState<string[]>([]);
  const [stats, setStats] = useState<StatsOut | null>(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [assemblyType, setAssemblyType] = useState<AssemblyType>("");
  const [sortBy, setSortBy] = useState<SortBy>("name");

  const searchTimer = useRef<NodeJS.Timeout | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [search]);

  useEffect(() => { setPage(1); }, [region, assemblyType, sortBy]);

  const loadOfficials = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchOfficials({
        page,
        page_size: PAGE_SIZE,
        region,
        assembly_type: assemblyType,
        search: debouncedSearch,
        sort_by: sortBy,
      });
      setOfficials(data.results);
      setTotal(data.total);
    } catch {
      setOfficials([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, region, assemblyType, debouncedSearch, sortBy]);

  useEffect(() => { loadOfficials(); }, [loadOfficials]);

  useEffect(() => {
    fetchRegions().then(setRegions).catch(() => { });
    fetchStats().then(setStats).catch(() => { });
  }, []);

  const hasActiveFilters = !!(region || assemblyType || debouncedSearch);
  const activeFilterCount = [region, assemblyType, debouncedSearch].filter(Boolean).length;

  const clearAll = () => { setSearch(""); setRegion(""); setAssemblyType(""); };

  return (
    <div
      className="page-container"
      style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 24px 60px" }}
    >
      {/* Hero */}
      <div style={{ marginBottom: 24 }}>
        <h1
          style={{
            fontFamily: "DM Serif Display, serif",
            fontSize: "clamp(24px, 4vw, 42px)",
            fontWeight: 400,
            color: "var(--ink-900)",
            margin: "0 0 6px",
            letterSpacing: "-0.5px",
            lineHeight: 1.15,
          }}
        >
          Ghana's public office directory
        </h1>
        <p className="hero-sub" style={{ fontSize: 15, color: "var(--ink-500)", margin: 0 }}>
          Find your Metropolitan, Municipal or District Chief Executive — then rate them.
        </p>
      </div>

      {/* Stats */}
      <StatsBar stats={stats} />

      {/* Search + mobile filter button row */}
      <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
        <div style={{ position: "relative", flex: 1 }}>
          <SearchIcon />
          <input
            className="input"
            type="search"
            placeholder="Search by name or district..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 38 }}
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              style={{
                position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)",
                background: "none", border: "none", cursor: "pointer",
                color: "var(--ink-300)", fontSize: 20, lineHeight: 1,
              }}
            >
              ×
            </button>
          )}
        </div>

        {/* Mobile filter button — hidden on desktop via CSS */}
        <button
          className="mobile-filter-btn btn-outline"
          onClick={() => setFilterSheetOpen(true)}
          style={{
            display: "none", // CSS overrides this on mobile/tablet
            flexShrink: 0,
            gap: 6,
            position: "relative",
            whiteSpace: "nowrap",
          }}
        >
          <FilterIcon />
          Filters
          {activeFilterCount > 0 && (
            <span style={{
              position: "absolute", top: -6, right: -6,
              width: 18, height: 18, borderRadius: "50%",
              background: "var(--gold)", color: "#fff",
              fontSize: 10, fontWeight: 700,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Layout */}
      <div style={{ display: "flex", gap: 32, alignItems: "flex-start" }}>

        {/* Desktop sidebar */}
        <div className="desktop-sidebar">
          <FiltersPanel
            regions={regions}
            region={region}
            assemblyType={assemblyType}
            sortBy={sortBy}
            onRegionChange={setRegion}
            onTypeChange={setAssemblyType}
            onSortChange={setSortBy}
            totalResults={total}
          />
        </div>

        {/* Grid */}
        <div style={{ flex: 1, minWidth: 0 }}>

          {/* Active filter chips */}
          {hasActiveFilters && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              {debouncedSearch && <Chip label={`"${debouncedSearch}"`} onRemove={() => setSearch("")} />}
              {region && <Chip label={region} onRemove={() => setRegion("")} />}
              {assemblyType && <Chip label={assemblyType} onRemove={() => setAssemblyType("")} />}
              <button
                onClick={clearAll}
                style={{ fontSize: 12, color: "var(--ink-400)", background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}
              >
                Clear all
              </button>
            </div>
          )}

          {loading ? (
            <div className="official-grid card-grid" style={{ display: "grid", gap: 12 }}>
              {Array.from({ length: 12 }).map((_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : officials.length === 0 ? (
            <EmptyState search={debouncedSearch} onClear={clearAll} />
          ) : (
            <div className="official-grid card-grid" style={{ display: "grid", gap: 12 }}>
              {officials.map(o => <OfficialCard key={o.id} official={o} />)}
            </div>
          )}

          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onChange={p => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
          />
        </div>
      </div>

      {/* Mobile filter bottom sheet */}
      <MobileFilterSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        regions={regions}
        region={region}
        assemblyType={assemblyType}
        sortBy={sortBy}
        totalResults={total}
        onRegionChange={setRegion}
        onTypeChange={setAssemblyType}
        onSortChange={setSortBy}
        onClearAll={clearAll}
      />
    </div>
  );
}

function Chip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      background: "var(--ink-100)", color: "var(--ink-700)",
      padding: "4px 10px", borderRadius: 20, fontSize: 12, fontWeight: 500,
    }}>
      {label}
      <button
        onClick={onRemove}
        style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-400)", fontSize: 14, lineHeight: 1, padding: 0 }}
      >
        ×
      </button>
    </span>
  );
}

function EmptyState({ search, onClear }: { search: string; onClear: () => void }) {
  return (
    <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--ink-400)" }}>
      <p style={{ fontFamily: "DM Serif Display, serif", fontSize: 20, color: "var(--ink-600)", marginBottom: 8 }}>
        No officials found
      </p>
      <p style={{ fontSize: 14, marginBottom: 20 }}>
        {search
          ? `No results for "${search}". Try a different name or district.`
          : "No officials match the selected filters."}
      </p>
      <button className="btn-outline" onClick={onClear}>Clear filters</button>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      width="16" height="16" viewBox="0 0 16 16" fill="none"
      style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}
    >
      <circle cx="6.5" cy="6.5" r="4.5" stroke="var(--ink-300)" strokeWidth="1.3" />
      <path d="M10 10l3 3" stroke="var(--ink-300)" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M1 2.5h12M3 7h8M5 11.5h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

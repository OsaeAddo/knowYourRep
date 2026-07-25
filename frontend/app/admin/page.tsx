"use client";

import { useEffect, useState } from "react";
import { adminFetchRegions, adminFetchFlaggedRatings, APIError } from "@/lib/adminApi";
import { fetchStats } from "@/lib/api";
import type { StatsOut } from "@/types";

export default function AdminDashboard() {
  const [stats, setStats]         = useState<StatsOut | null>(null);
  const [flaggedCount, setFlagged] = useState<number | null>(null);
  const [regionCount, setRegions]  = useState<number | null>(null);
  const [loading, setLoading]      = useState(true);
  const [error, setError]          = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetchStats(),
      adminFetchFlaggedRatings(1),
      adminFetchRegions(),
    ])
      .then(([s, f, r]) => {
        setStats(s);
        setFlagged(f.total);
        setRegions(r.length);
      })
      .catch(e => setError(e instanceof APIError ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ maxWidth: 900 }}>
      <PageHeader
        title="Dashboard"
        subtitle="Platform overview and quick actions"
      />

      {error && <ErrorBanner message={error} />}

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 14, marginBottom: 36 }}>
        <StatCard label="Total officials" value={loading ? "—" : String(stats?.total_officials ?? 0)} accent="#f59e0b" />
        <StatCard label="Regions"         value={loading ? "—" : String(regionCount ?? 16)}            accent="#16a34a" />
        <StatCard label="Total ratings"   value={loading ? "—" : String(stats?.total_ratings ?? 0)}   accent="#378add" />
        <StatCard label="Flagged ratings" value={loading ? "—" : String(flaggedCount ?? 0)}            accent={flaggedCount ? "#e11d48" : "#8a8070"} />
      </div>

      {/* Quick actions */}
      <Section title="Quick actions">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <ActionCard
            href="/admin/officials/new"
            title="Add official"
            description="Create a new MMDCE profile"
            icon="+"
          />
          <ActionCard
            href="/admin/officials"
            title="Manage officials"
            description="Edit, deactivate or search officials"
            icon="👤"
          />
          <ActionCard
            href="/admin/ratings"
            title="Moderation queue"
            description={flaggedCount ? `${flaggedCount} flagged rating${flaggedCount !== 1 ? "s" : ""} need review` : "No flagged ratings"}
            icon="🚩"
            urgent={!!flaggedCount}
          />
        </div>
      </Section>

      {/* Breakdown by assembly type */}
      {stats && (
        <Section title="Officials by assembly type">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {Object.entries(stats.by_assembly_type).map(([type, count]) => {
              const pct = Math.round((count / stats.total_officials) * 100);
              const colour = { Metropolitan: "#f59e0b", Municipal: "#16a34a", District: "#378add" }[type] ?? "#8a8070";
              return (
                <div key={type}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 13, color: "var(--ink-700)" }}>{type}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-800)" }}>{count} <span style={{ color: "var(--ink-400)", fontWeight: 400 }}>({pct}%)</span></span>
                  </div>
                  <div style={{ height: 6, background: "var(--ink-100)", borderRadius: 3, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${pct}%`, background: colour, borderRadius: 3, transition: "width 0.6s cubic-bezier(0.16,1,0.3,1)" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      )}
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div style={{
      background: "#fff", border: "1px solid var(--ink-200)", borderRadius: 10,
      padding: "18px 20px", borderTop: `3px solid ${accent}`,
    }}>
      <p style={{ fontFamily: "DM Serif Display, serif", fontSize: 30, margin: "0 0 3px", color: "var(--ink-900)", lineHeight: 1 }}>
        {value}
      </p>
      <p style={{ fontSize: 12, color: "var(--ink-400)", margin: 0 }}>{label}</p>
    </div>
  );
}

function ActionCard({ href, title, description, icon, urgent }: {
  href: string; title: string; description: string; icon: string; urgent?: boolean;
}) {
  return (
    <a
      href={href}
      style={{
        display: "block", textDecoration: "none",
        background: "#fff", border: `1.5px solid ${urgent ? "#fecdd3" : "var(--ink-200)"}`,
        borderRadius: 10, padding: "18px 20px", width: 220,
        transition: "border-color 0.12s, box-shadow 0.12s",
      }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 4px 14px rgba(0,0,0,0.07)"; e.currentTarget.style.borderColor = urgent ? "#f9a8d4" : "var(--ink-300)"; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.borderColor = urgent ? "#fecdd3" : "var(--ink-200)"; }}
    >
      <span style={{ fontSize: 22, display: "block", marginBottom: 10 }}>{icon}</span>
      <p style={{ fontSize: 14, fontWeight: 600, color: "var(--ink-900)", margin: "0 0 4px" }}>{title}</p>
      <p style={{ fontSize: 12, color: urgent ? "var(--crimson)" : "var(--ink-400)", margin: 0, lineHeight: 1.5 }}>{description}</p>
    </a>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 36 }}>
      <h2 style={{ fontFamily: "DM Serif Display, serif", fontSize: 18, fontWeight: 400, color: "var(--ink-800)", margin: "0 0 16px" }}>
        {title}
      </h2>
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28, flexWrap: "wrap", gap: 12 }}>
      <div>
        <h1 style={{ fontFamily: "DM Serif Display, serif", fontSize: 26, fontWeight: 400, color: "var(--ink-900)", margin: "0 0 3px" }}>
          {title}
        </h1>
        {subtitle && <p style={{ fontSize: 13, color: "var(--ink-400)", margin: 0 }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div style={{
      background: "#fff1f2", border: "1px solid #fecdd3", borderRadius: 8,
      padding: "11px 16px", marginBottom: 20, fontSize: 13, color: "#9f1239",
    }}>
      {message}
    </div>
  );
}

"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import type { OfficialSummary } from "@/types";
import {
  adminFetchOfficials, adminUpdateOfficial,
  adminDeleteOfficial, APIError,
} from "@/lib/adminApi";
import {
  PageHeader, ErrorBanner, Table, Th, Td,
  Badge, ConfirmDialog, EmptyState, CenteredSpinner,
} from "@/components/AdminUI";
import { getAvatarPalette, getInitials, formatScore } from "@/lib/utils";

const PAGE_SIZE = 25;

type Confirm = { type: "deactivate" | "activate" | "delete"; official: OfficialSummary };

export default function AdminOfficialsPage() {
  const [officials, setOfficials] = useState<OfficialSummary[]>([]);
  const [total, setTotal]         = useState(0);
  const [page, setPage]           = useState(1);
  const [search, setSearch]       = useState("");
  const [debSearch, setDebSearch] = useState("");
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [confirm, setConfirm]     = useState<Confirm | null>(null);
  const [actioning, setActioning] = useState<number | null>(null);
  const timer = useRef<NodeJS.Timeout | null>(null);

  // Debounce search
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { setDebSearch(search); setPage(1); }, 350);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminFetchOfficials(page, PAGE_SIZE, debSearch);
      setOfficials(data.results);
      setTotal(data.total);
    } catch (e) {
      setError(e instanceof APIError ? e.message : "Failed to load officials");
    } finally {
      setLoading(false);
    }
  }, [page, debSearch]);

  useEffect(() => { load(); }, [load]);

  async function handleConfirm() {
    if (!confirm) return;
    setActioning(confirm.official.id);
    setConfirm(null);
    try {
      if (confirm.type === "delete") {
        await adminDeleteOfficial(confirm.official.id);
      } else {
        await adminUpdateOfficial(confirm.official.id, {
          is_active: confirm.type === "activate",
        });
      }
      await load();
    } catch (e) {
      setError(e instanceof APIError ? e.message : "Action failed");
    } finally {
      setActioning(null);
    }
  }

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <>
      <PageHeader
        title="Officials"
        subtitle={`${total} total officials`}
        action={
          <a href="/admin/officials/new" className="btn-primary" style={{ textDecoration: "none" }}>
            + Add official
          </a>
        }
      />

      {error && <ErrorBanner message={error} />}

      {/* Search */}
      <div style={{ position: "relative", marginBottom: 18, maxWidth: 360 }}>
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none"
          style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
          <circle cx="6.5" cy="6.5" r="4.5" stroke="var(--ink-300)" strokeWidth="1.3" />
          <path d="M10 10l3 3" stroke="var(--ink-300)" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <input
          className="input"
          type="search"
          placeholder="Search by name or assembly…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ paddingLeft: 34 }}
        />
      </div>

      {loading ? (
        <CenteredSpinner />
      ) : officials.length === 0 ? (
        <EmptyState
          message={debSearch ? `No results for "${debSearch}"` : "No officials found"}
          action={debSearch ? <button className="btn-outline" onClick={() => setSearch("")}>Clear search</button> : undefined}
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Official</Th>
              <Th>Assembly</Th>
              <Th>Region</Th>
              <Th>Type</Th>
              <Th right>Rating</Th>
              <Th>Status</Th>
              <Th right>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {officials.map(o => {
              const palette  = getAvatarPalette(o.full_name);
              const initials = getInitials(o.full_name);
              const busy     = actioning === o.id;
              return (
                <tr key={o.id} style={{ opacity: busy ? 0.5 : 1, transition: "opacity 0.2s" }}>
                  <Td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                        background: palette.bg, color: palette.text,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 11, fontWeight: 600,
                      }}>
                        {initials}
                      </div>
                      <div>
                        <p style={{ margin: 0, fontWeight: 500, color: "var(--ink-900)", fontSize: 13 }}>
                          {o.full_name}
                        </p>
                        <p style={{ margin: 0, fontSize: 11, color: "var(--ink-400)" }}>
                          ID #{o.id}
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td>{o.assembly}</Td>
                  <Td muted>{o.region.name}</Td>
                  <Td>
                    <Badge
                      label={o.assembly_type}
                      colour={o.assembly_type === "Metropolitan" ? "amber" : o.assembly_type === "Municipal" ? "green" : "blue"}
                    />
                  </Td>
                  <Td right>
                    {o.rating_avg_overall !== null
                      ? <span style={{ fontWeight: 600, color: "var(--ink-800)" }}>★ {formatScore(o.rating_avg_overall)}</span>
                      : <span style={{ color: "var(--ink-300)", fontSize: 12 }}>—</span>
                    }
                    {o.rating_count > 0 && (
                      <span style={{ fontSize: 11, color: "var(--ink-300)", marginLeft: 4 }}>({o.rating_count})</span>
                    )}
                  </Td>
                  <Td>
                    <Badge label={o.is_active ? "Active" : "Inactive"} colour={o.is_active ? "green" : "gray"} />
                  </Td>
                  <Td right>
                    <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                      <a
                        href={`/admin/officials/${o.id}/edit`}
                        style={{
                          fontSize: 12, padding: "5px 10px", borderRadius: 5,
                          border: "1px solid var(--ink-200)", color: "var(--ink-600)",
                          textDecoration: "none", background: "#fff",
                          transition: "background 0.1s",
                        }}
                      >
                        Edit
                      </a>
                      <button
                        onClick={() => setConfirm({ type: o.is_active ? "deactivate" : "activate", official: o })}
                        disabled={busy}
                        style={{
                          fontSize: 12, padding: "5px 10px", borderRadius: 5,
                          border: "1px solid var(--ink-200)", cursor: "pointer",
                          color: o.is_active ? "var(--ink-500)" : "var(--forest)",
                          background: "#fff", fontFamily: "inherit",
                        }}
                      >
                        {o.is_active ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        onClick={() => setConfirm({ type: "delete", official: o })}
                        disabled={busy}
                        style={{
                          fontSize: 12, padding: "5px 10px", borderRadius: 5,
                          border: "1px solid #fecdd3", cursor: "pointer",
                          color: "var(--crimson)", background: "#fff", fontFamily: "inherit",
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 18, fontSize: 13, color: "var(--ink-400)" }}>
          <span>
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} of {total}
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn-outline"
              onClick={() => setPage(p => p - 1)}
              disabled={page === 1}
              style={{ padding: "6px 14px", fontSize: 13 }}
            >
              ← Prev
            </button>
            <span style={{ display: "flex", alignItems: "center", padding: "0 8px" }}>
              {page} / {totalPages}
            </span>
            <button
              className="btn-outline"
              onClick={() => setPage(p => p + 1)}
              disabled={page === totalPages}
              style={{ padding: "6px 14px", fontSize: 13 }}
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          danger={confirm.type === "delete"}
          message={
            confirm.type === "delete"
              ? `Permanently delete ${confirm.official.full_name}? This also deletes all their ratings and cannot be undone.`
              : confirm.type === "deactivate"
              ? `Deactivate ${confirm.official.full_name}? They will be hidden from the public directory.`
              : `Reactivate ${confirm.official.full_name}? They will appear in the public directory again.`
          }
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </>
  );
}

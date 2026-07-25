"use client";

import { useCallback, useEffect, useState } from "react";
import type { Rating } from "@/types";
import {
  adminFetchFlaggedRatings,
  adminFlagRating,
  adminDeleteRating,
  APIError,
} from "@/lib/adminApi";
import {
  PageHeader, ErrorBanner, Table, Th, Td,
  ConfirmDialog, EmptyState, CenteredSpinner,
} from "@/components/AdminUI";
import { scoreBarColour } from "@/lib/utils";

type Confirm = { type: "unflag" | "delete"; rating: Rating };

export default function AdminRatingsPage() {
  const [ratings, setRatings]   = useState<Rating[]>([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [confirm, setConfirm]   = useState<Confirm | null>(null);
  const [actioning, setActioning] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminFetchFlaggedRatings(page);
      setRatings(data.results);
      setTotal(data.total);
    } catch (e) {
      setError(e instanceof APIError ? e.message : "Failed to load ratings");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  async function handleConfirm() {
    if (!confirm) return;
    setActioning(confirm.rating.id);
    setConfirm(null);
    try {
      if (confirm.type === "delete") {
        await adminDeleteRating(confirm.rating.id);
      } else {
        await adminFlagRating(confirm.rating.id, false);
      }
      await load();
    } catch (e) {
      setError(e instanceof APIError ? e.message : "Action failed");
    } finally {
      setActioning(null);
    }
  }

  const totalPages = Math.ceil(total / 20);

  return (
    <>
      <PageHeader
        title="Moderation queue"
        subtitle={total > 0 ? `${total} flagged rating${total !== 1 ? "s" : ""} need review` : "No flagged ratings"}
      />

      {error && <ErrorBanner message={error} />}

      {/* What counts as flagged? */}
      <div style={{
        background: "#fff", border: "1px solid var(--ink-200)", borderRadius: 8,
        padding: "12px 16px", marginBottom: 20,
        fontSize: 13, color: "var(--ink-600)", lineHeight: 1.6,
      }}>
        <strong style={{ color: "var(--ink-800)" }}>How ratings get here:</strong>{" "}
        Ratings are flagged automatically when they arrive from outside Ghana, or manually
        via the admin API. Review each one and either <em>approve</em> (unflag — it stays
        in the public average) or <em>delete</em> it permanently.
      </div>

      {loading ? (
        <CenteredSpinner />
      ) : ratings.length === 0 ? (
        <EmptyState message="No flagged ratings — queue is clear ✓" />
      ) : (
        <>
          <Table>
            <thead>
              <tr>
                <Th>ID</Th>
                <Th>Official ID</Th>
                <Th>Overall</Th>
                <Th>Dimensions</Th>
                <Th>Comment</Th>
                <Th>Country</Th>
                <Th>Date</Th>
                <Th>Flag reason</Th>
                <Th right>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {ratings.map(r => {
                const busy = actioning === r.id;
                return (
                  <tr key={r.id} style={{ opacity: busy ? 0.4 : 1, transition: "opacity 0.2s" }}>
                    <Td mono muted>#{r.id}</Td>
                    <Td>
                      <a
                        href={`/official/${r.official_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "var(--ink-700)", fontSize: 13 }}
                      >
                        #{r.official_id} ↗
                      </a>
                    </Td>
                    <Td>
                      <span style={{
                        fontWeight: 700, fontSize: 14,
                        color: scoreBarColour(r.score_overall),
                      }}>
                        {r.score_overall}/5
                      </span>
                    </Td>
                    <Td>
                      <div style={{ fontSize: 11, color: "var(--ink-400)", lineHeight: 1.7 }}>
                        {r.score_development    != null && <div>Dev: {r.score_development}</div>}
                        {r.score_visibility     != null && <div>Vis: {r.score_visibility}</div>}
                        {r.score_responsiveness != null && <div>Res: {r.score_responsiveness}</div>}
                        {r.score_development == null && r.score_visibility == null && r.score_responsiveness == null && (
                          <span style={{ color: "var(--ink-200)" }}>—</span>
                        )}
                      </div>
                    </Td>
                    <Td>
                      {r.comment ? (
                        <span style={{
                          display: "block", maxWidth: 220,
                          overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                          fontSize: 13, color: "var(--ink-700)",
                        }} title={r.comment}>
                          {r.comment}
                        </span>
                      ) : (
                        <span style={{ color: "var(--ink-200)", fontSize: 12 }}>No comment</span>
                      )}
                    </Td>
                    <Td>
                      <span style={{
                        fontFamily: "monospace", fontSize: 12,
                        background: r.country_code === "GH" ? "#dcfce7" : "#fee2e2",
                        color: r.country_code === "GH" ? "#166534" : "#991b1b",
                        padding: "2px 7px", borderRadius: 4,
                      }}>
                        {r.country_code ?? "??"}
                      </span>
                    </Td>
                    <Td muted>
                      {new Date(r.created_at).toLocaleDateString("en-GH", {
                        day: "numeric", month: "short", year: "numeric",
                      })}
                    </Td>
                    <Td>
                      <span style={{ fontSize: 12, color: "var(--ink-400)", fontStyle: "italic" }}>
                        {r.flag_reason ?? "—"}
                      </span>
                    </Td>
                    <Td right>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        <button
                          onClick={() => setConfirm({ type: "unflag", rating: r })}
                          disabled={busy}
                          style={{
                            fontSize: 12, padding: "5px 10px", borderRadius: 5,
                            border: "1px solid #bbf7d0", cursor: "pointer",
                            color: "#166534", background: "#f0fdf4", fontFamily: "inherit",
                          }}
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => setConfirm({ type: "delete", rating: r })}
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 16 }}>
              <button
                className="btn-outline"
                onClick={() => setPage(p => p - 1)}
                disabled={page === 1}
                style={{ padding: "6px 14px", fontSize: 13 }}
              >
                ← Prev
              </button>
              <span style={{ display: "flex", alignItems: "center", padding: "0 8px", fontSize: 13, color: "var(--ink-400)" }}>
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
          )}
        </>
      )}

      {confirm && (
        <ConfirmDialog
          danger={confirm.type === "delete"}
          message={
            confirm.type === "delete"
              ? `Permanently delete rating #${confirm.rating.id}? This will also update the official's score aggregate.`
              : `Approve rating #${confirm.rating.id}? It will be unflagged and included in the public score.`
          }
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </>
  );
}

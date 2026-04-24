"use client";

import { useState, useEffect } from "react";
import type { OfficialDetail } from "@/types";
import { submitRating, APIError } from "@/lib/api";

interface Props {
  official: OfficialDetail;
  onClose: () => void;
  onSuccess: () => void;
}

const DIMENSIONS = [
  { key: "score_development",    label: "Development",    hint: "Roads, infrastructure, projects" },
  { key: "score_visibility",     label: "Visibility",     hint: "Community presence & communication" },
  { key: "score_responsiveness", label: "Responsiveness", hint: "Addressing citizen concerns" },
] as const;

type DimKey = (typeof DIMENSIONS)[number]["key"];

interface Scores {
  score_overall: number;
  score_development: number | null;
  score_visibility: number | null;
  score_responsiveness: number | null;
  comment: string;
}

function StarPicker({
  value,
  onChange,
  label,
  large,
}: {
  value: number | null;
  onChange: (v: number) => void;
  label: string;
  large?: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const active = hover ?? value;
  const size = large ? 32 : 22;

  return (
    <div style={{ display: "flex", gap: large ? 6 : 4 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          aria-label={`${n} star${n !== 1 ? "s" : ""} for ${label}`}
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(null)}
          style={{
            background: "none",
            border: "none",
            padding: 2,
            cursor: "pointer",
            transition: "transform 0.1s",
            transform: hover === n ? "scale(1.15)" : "scale(1)",
          }}
        >
          <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
            <polygon
              points="8,1.5 9.6,6 14.5,6 10.6,9 12.1,14 8,11 3.9,14 5.4,9 1.5,6 6.4,6"
              fill={active !== null && n <= active ? "#f59e0b" : "none"}
              stroke={active !== null && n <= active ? "#f59e0b" : "#c8c1b6"}
              strokeWidth={1.2}
            />
          </svg>
        </button>
      ))}
    </div>
  );
}

export default function RatingModal({ official, onClose, onSuccess }: Props) {
  const [scores, setScores] = useState<Scores>({
    score_overall: 0,
    score_development: null,
    score_visibility: null,
    score_responsiveness: null,
    comment: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lock body scroll while modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const setDim = (key: DimKey | "score_overall", val: number) => {
    setScores(s => ({ ...s, [key]: val }));
  };

  const handleSubmit = async () => {
    if (scores.score_overall === 0) {
      setError("Please give an overall rating before submitting.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await submitRating(official.id, {
        score_overall: scores.score_overall,
        score_development: scores.score_development ?? undefined,
        score_visibility: scores.score_visibility ?? undefined,
        score_responsiveness: scores.score_responsiveness ?? undefined,
        comment: scores.comment.trim() || undefined,
      });
      onSuccess();
    } catch (e) {
      if (e instanceof APIError) {
        if (e.status === 403) {
          setError("Ratings are only available from Ghana.");
        } else if (e.status === 409) {
          setError("You have already rated this official.");
        } else {
          setError(e.message);
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    // Backdrop
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      className="rating-modal-backdrop"
      style={{
        position: "fixed", inset: 0,
        background: "rgba(26, 23, 20, 0.6)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 100, padding: 20,
        animation: "fadeIn 0.2s ease",
      }}
    >
      <div
        className="rating-modal-inner"
        style={{
          background: "#fff",
          borderRadius: 14,
          width: "100%",
          maxWidth: 480,
          maxHeight: "90vh",
          overflowY: "auto",
          animation: "fadeUp 0.25s cubic-bezier(0.16,1,0.3,1)",
        }}
      >
        {/* Header */}
        <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid var(--ink-100)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <p style={{ fontSize: 11, color: "var(--ink-400)", margin: "0 0 2px", textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 500 }}>
                Rate this official
              </p>
              <h2 style={{ fontFamily: "DM Serif Display, serif", fontSize: 20, margin: 0, color: "var(--ink-900)" }}>
                {official.full_name}
              </h2>
              <p style={{ fontSize: 13, color: "var(--ink-500)", margin: "2px 0 0" }}>
                {official.assembly}
              </p>
            </div>
            <button
              onClick={onClose}
              style={{
                background: "none", border: "none", cursor: "pointer",
                color: "var(--ink-400)", fontSize: 22, lineHeight: 1, padding: 4,
              }}
            >
              ×
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: "20px 24px 24px" }}>

          {/* Overall rating - big stars */}
          <div style={{ marginBottom: 24, textAlign: "center" }}>
            <p style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-700)", marginBottom: 10 }}>
              Overall performance
            </p>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <StarPicker
                value={scores.score_overall || null}
                onChange={v => setDim("score_overall", v)}
                label="overall"
                large
              />
            </div>
            {scores.score_overall > 0 && (
              <p style={{ fontSize: 12, color: "var(--ink-400)", marginTop: 6 }}>
                {["", "Poor", "Below average", "Average", "Good", "Excellent"][scores.score_overall]}
              </p>
            )}
          </div>

          {/* Dimension ratings */}
          <div style={{ borderTop: "1px solid var(--ink-100)", paddingTop: 18, marginBottom: 18 }}>
            <p style={{ fontSize: 12, color: "var(--ink-400)", marginBottom: 14, fontWeight: 500 }}>
              Optional — rate specific areas
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {DIMENSIONS.map(dim => (
                <div key={dim.key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 500, margin: 0, color: "var(--ink-700)" }}>{dim.label}</p>
                    <p style={{ fontSize: 11, color: "var(--ink-400)", margin: "1px 0 0" }}>{dim.hint}</p>
                  </div>
                  <StarPicker
                    value={scores[dim.key]}
                    onChange={v => setDim(dim.key, v)}
                    label={dim.label}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Comment */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: "var(--ink-700)", display: "block", marginBottom: 6 }}>
              Comment <span style={{ color: "var(--ink-300)", fontWeight: 400 }}>(optional)</span>
            </label>
            <textarea
              className="input"
              rows={3}
              maxLength={1000}
              placeholder="Share your experience or observations..."
              value={scores.comment}
              onChange={e => setScores(s => ({ ...s, comment: e.target.value }))}
              style={{ resize: "vertical", fontFamily: "inherit" }}
            />
            <p style={{ fontSize: 11, color: "var(--ink-300)", margin: "4px 0 0", textAlign: "right" }}>
              {scores.comment.length}/1000
            </p>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: "#fff1f2", border: "1px solid #fecdd3",
              borderRadius: 8, padding: "10px 14px", marginBottom: 16,
              fontSize: 13, color: "#9f1239",
            }}>
              {error}
            </div>
          )}

          {/* Geo note */}
          <p style={{ fontSize: 11, color: "var(--ink-300)", textAlign: "center", marginBottom: 14 }}>
            Ratings are anonymous and only available from Ghana
          </p>

          {/* Submit */}
          <button
            className="btn-primary"
            onClick={handleSubmit}
            disabled={loading || scores.score_overall === 0}
            style={{
              width: "100%",
              justifyContent: "center",
              opacity: loading || scores.score_overall === 0 ? 0.5 : 1,
            }}
          >
            {loading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Submitting…</> : "Submit rating"}
          </button>
        </div>
      </div>
    </div>
  );
}

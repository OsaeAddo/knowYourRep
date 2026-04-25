"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { OfficialDetail, PaginatedRatings } from "@/types";
import { fetchOfficial, fetchRatings } from "@/lib/api";
import RatingModal from "@/components/RatingModal";
import { ProfileSkeleton } from "@/components/Skeletons";
import {
  getAvatarPalette, getInitials, formatScore,
  scoreToGrade, scoreBarWidth, scoreBarColour,
  assemblyTypeBadgeStyle, formatDate, plural,
} from "@/lib/utils";

const DIMENSIONS = [
  { key: "rating_avg_development"    as const, label: "Development" },
  { key: "rating_avg_visibility"     as const, label: "Visibility" },
  { key: "rating_avg_responsiveness" as const, label: "Responsiveness" },
];

export default function OfficialPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);

  const [official, setOfficial] = useState<OfficialDetail | null>(null);
  const [ratings, setRatings] = useState<PaginatedRatings | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [rated, setRated] = useState(false);

  const load = async () => {
    try {
      const [off, rat] = await Promise.all([fetchOfficial(id), fetchRatings(id)]);
      setOfficial(off);
      setRatings(rat);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  const handleSuccess = async () => {
    setShowModal(false);
    setRated(true);
    await load();
  };

  if (loading) return <ProfileSkeleton />;
  if (notFound || !official) return <NotFound onBack={() => router.push("/")} />;

  const palette = getAvatarPalette(official.full_name);
  const initials = getInitials(official.full_name);
  const grade = scoreToGrade(official.rating_avg_overall);
  const badge = assemblyTypeBadgeStyle(official.assembly_type);

  return (
    <>
      <div
        className="page-container profile-content-pad"
        style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 24px 60px" }}
      >
        {/* Breadcrumb */}
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          marginBottom: 24, fontSize: 13, color: "var(--ink-400)",
          flexWrap: "wrap",
        }}>
          <button
            onClick={() => router.push("/")}
            style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink-500)", fontSize: 13, fontFamily: "inherit", padding: 0, fontWeight: 500 }}
          >
            ← Directory
          </button>
          <span className="breadcrumb-region" style={{ display: "contents" }}>
            <span style={{ color: "var(--ink-200)" }}>/</span>
            <span>{official.region.name}</span>
          </span>
          <span style={{ color: "var(--ink-200)" }}>/</span>
          <span style={{ color: "var(--ink-700)", fontWeight: 500 }}>{official.full_name}</span>
        </div>

        {/* Two-column layout — collapses on mobile via CSS */}
        <div
          className="profile-layout"
          style={{ display: "flex", gap: 28, alignItems: "flex-start" }}
        >
          {/* Left / sidebar */}
          <div
            className="profile-sidebar"
            style={{ flex: "0 0 260px", display: "flex", flexDirection: "column", gap: 12 }}
          >
            {/* Identity card */}
            <div style={{
              background: "#fff", border: "1px solid var(--ink-200)",
              borderRadius: 12, padding: 24, textAlign: "center",
              animation: "fadeUp 0.3s cubic-bezier(0.16,1,0.3,1)",
            }}>
              {official.photo_url ? (
                <img
                  src={official.photo_url}
                  alt={official.full_name}
                  style={{
                    width: 80, height: 80, borderRadius: "50%",
                    objectFit: "cover", margin: "0 auto 12px", display: "block",
                    border: "3px solid var(--ink-100)",
                  }}
                />
              ) : (
                <div style={{
                  width: 80, height: 80, borderRadius: "50%",
                  background: palette.bg, color: palette.text,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "DM Serif Display, serif", fontSize: 26,
                  margin: "0 auto 12px",
                }}>
                  {initials}
                </div>
              )}

              <h1 style={{
                fontFamily: "DM Serif Display, serif",
                fontSize: 19, fontWeight: 400,
                color: "var(--ink-900)", margin: "0 0 3px", lineHeight: 1.25,
              }}>
                {official.full_name}
              </h1>
              <p style={{ fontSize: 13, color: "var(--ink-500)", margin: "0 0 12px" }}>
                {official.title}
              </p>
              <span style={{
                fontSize: 11, fontWeight: 500,
                padding: "4px 10px", borderRadius: 20,
                background: badge.bg, color: badge.text,
              }}>
                {official.assembly_type}
              </span>
            </div>

            {/* Info card */}
            <div style={{
              background: "#fff", border: "1px solid var(--ink-200)",
              borderRadius: 12, padding: 18,
              animation: "fadeUp 0.3s 0.05s cubic-bezier(0.16,1,0.3,1) both",
            }}>
              <InfoRow label="Assembly"  value={official.assembly} />
              <InfoRow label="Region"    value={official.region.name} />
              <InfoRow label="Appointed" value={formatDate(official.date_appointed)} />
              {official.notes && <InfoRow label="Notes" value={official.notes} />}
            </div>

            {/* Rate button — desktop only, hidden on mobile via CSS */}
            <div className="sidebar-rate-btn" style={{ display: "flex" }}>
              {!rated ? (
                <button
                  className="btn-primary"
                  onClick={() => setShowModal(true)}
                  style={{ width: "100%", justifyContent: "center", fontSize: 15, padding: "13px 20px" }}
                >
                  ★ Rate this official
                </button>
              ) : (
                <div style={{
                  width: "100%",
                  background: "#f0fdf4", border: "1px solid #bbf7d0",
                  borderRadius: 10, padding: "12px 16px",
                  fontSize: 13, color: "#15803d", textAlign: "center",
                }}>
                  ✓ Thank you for rating
                </div>
              )}
            </div>
          </div>

          {/* Right / main */}
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>

            {/* Score card */}
            <div style={{
              background: "#fff", border: "1px solid var(--ink-200)", borderRadius: 12,
              padding: 24, animation: "fadeUp 0.3s 0.08s cubic-bezier(0.16,1,0.3,1) both",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22 }}>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ink-400)", margin: "0 0 4px" }}>
                    Public rating
                  </p>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
                    <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 40, color: "var(--ink-900)", lineHeight: 1 }}>
                      {formatScore(official.rating_avg_overall)}
                    </span>
                    <span style={{ fontSize: 15, color: "var(--ink-300)" }}>/5</span>
                  </div>
                  <p style={{ fontSize: 13, color: "var(--ink-400)", margin: "3px 0 0" }}>
                    {official.rating_count === 0
                      ? "No ratings yet — be the first"
                      : plural(official.rating_count, "rating")}
                  </p>
                </div>
                <div style={{
                  width: 56, height: 56, borderRadius: 10,
                  background: grade.colour + "15",
                  border: `2px solid ${grade.colour}25`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontFamily: "DM Serif Display, serif",
                  fontSize: 28, color: grade.colour,
                }}>
                  {grade.grade}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
                {DIMENSIONS.map(dim => {
                  const score = official[dim.key];
                  return (
                    <div key={dim.key}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                        <span style={{ fontSize: 13, color: "var(--ink-600)" }}>{dim.label}</span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-800)" }}>
                          {formatScore(score)}
                        </span>
                      </div>
                      <div style={{ height: 6, background: "var(--ink-100)", borderRadius: 3, overflow: "hidden" }}>
                        <div style={{
                          height: "100%",
                          width: scoreBarWidth(score),
                          background: scoreBarColour(score),
                          borderRadius: 3,
                          transition: "width 0.6s cubic-bezier(0.16,1,0.3,1)",
                        }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Comments */}
            {ratings && ratings.results.filter(r => r.comment).length > 0 && (
              <div style={{
                background: "#fff", border: "1px solid var(--ink-200)", borderRadius: 12, padding: 22,
                animation: "fadeUp 0.3s 0.12s cubic-bezier(0.16,1,0.3,1) both",
              }}>
                <h2 style={{
                  fontFamily: "DM Serif Display, serif", fontSize: 17,
                  fontWeight: 400, margin: "0 0 16px", color: "var(--ink-800)",
                }}>
                  Recent comments
                </h2>
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {ratings.results
                    .filter(r => r.comment)
                    .slice(0, 5)
                    .map(r => (
                      <div key={r.id} style={{ borderLeft: "3px solid var(--ink-200)", paddingLeft: 14 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                          <span style={{ fontSize: 11, fontWeight: 600, color: scoreBarColour(r.score_overall) }}>
                            ★ {r.score_overall}/5
                          </span>
                          <span style={{ fontSize: 11, color: "var(--ink-300)" }}>
                            {new Date(r.created_at).toLocaleDateString("en-GH", { year: "numeric", month: "short" })}
                          </span>
                        </div>
                        <p style={{ fontSize: 13, color: "var(--ink-600)", margin: 0, lineHeight: 1.55 }}>
                          {r.comment}
                        </p>
                      </div>
                    ))}
                </div>
                {ratings.total > 5 && (
                  <p style={{ fontSize: 12, color: "var(--ink-300)", marginTop: 12 }}>
                    + {ratings.total - 5} more comments
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile sticky rate bar — shown on mobile/tablet via CSS */}
      <div className="mobile-rate-bar">
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 12, color: "var(--ink-500)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {official.full_name}
          </p>
          <p style={{ margin: 0, fontSize: 11, color: "var(--ink-300)" }}>
            {official.rating_count === 0 ? "No ratings yet" : plural(official.rating_count, "rating")}
          </p>
        </div>
        {!rated ? (
          <button
            className="btn-primary"
            onClick={() => setShowModal(true)}
            style={{ flexShrink: 0, padding: "10px 20px" }}
          >
            ★ Rate
          </button>
        ) : (
          <span style={{ fontSize: 13, color: "var(--forest)", fontWeight: 500 }}>✓ Rated</span>
        )}
      </div>

      {showModal && (
        <RatingModal
          official={official}
          onClose={() => setShowModal(false)}
          onSuccess={handleSuccess}
        />
      )}
    </>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "flex-start",
      padding: "8px 0", borderBottom: "1px solid var(--ink-100)",
    }}>
      <span style={{ fontSize: 12, color: "var(--ink-400)", flexShrink: 0, marginRight: 12 }}>{label}</span>
      <span style={{ fontSize: 13, color: "var(--ink-700)", textAlign: "right", fontWeight: 500 }}>{value}</span>
    </div>
  );
}

function NotFound({ onBack }: { onBack: () => void }) {
  return (
    <div style={{ maxWidth: 1200, margin: "80px auto", padding: "0 24px", textAlign: "center" }}>
      <p style={{ fontFamily: "DM Serif Display, serif", fontSize: 24, color: "var(--ink-700)", marginBottom: 8 }}>
        Official not found
      </p>
      <p style={{ fontSize: 14, color: "var(--ink-400)", marginBottom: 24 }}>
        This official may have been removed or the link is incorrect.
      </p>
      <button className="btn-primary" onClick={onBack}>← Back to directory</button>
    </div>
  );
}

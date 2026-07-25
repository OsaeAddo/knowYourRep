"use client";

import { useRouter } from "next/navigation";
import type { OfficialSummary } from "@/types";
import {
  getAvatarPalette,
  getInitials,
  formatScore,
  scoreToGrade,
  assemblyTypeBadgeStyle,
  assemblyTypeShort,
  plural,
} from "@/lib/utils";

interface Props {
  official: OfficialSummary;
}

export default function OfficialCard({ official }: Props) {
  const router = useRouter();
  const palette = getAvatarPalette(official.full_name);
  const initials = getInitials(official.full_name);
  const grade = scoreToGrade(official.rating_avg_overall);
  const badge = assemblyTypeBadgeStyle(official.assembly_type);

  return (
    <article
      onClick={() => router.push(`/official/${official.id}`)}
      className="official-card animate-fade-up"
      style={{
        background: "#fff",
        border: "1px solid var(--ink-200)",
        borderRadius: 10,
        padding: "20px",
        cursor: "pointer",
        transition: "border-color 0.15s, box-shadow 0.15s, transform 0.15s",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
      onMouseEnter={e => {
        const el = e.currentTarget;
        el.style.borderColor = "var(--ink-300)";
        el.style.boxShadow = "0 4px 16px rgba(0,0,0,0.07)";
        el.style.transform = "translateY(-2px)";
      }}
      onMouseLeave={e => {
        const el = e.currentTarget;
        el.style.borderColor = "var(--ink-200)";
        el.style.boxShadow = "none";
        el.style.transform = "translateY(0)";
      }}
    >
      {/* Top row: avatar + grade */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        {/* Avatar */}
        {official.photo_url ? (
          <img
            src={official.photo_url}
            alt={official.full_name}
            style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover", border: "2px solid var(--ink-100)" }}
          />
        ) : (
          <div
            style={{
              width: 42, height: 42,
              borderRadius: "50%",
              background: "rgba(138, 128, 112, 0.094)",
              color: "rgb(138, 128, 112)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "DM Serif Display, serif",
              fontSize: 16,
              fontWeight: 400,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
        )}

        {/* Grade badge */}
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 36, height: 36,
              borderRadius: 8,
              background: grade.colour + "18",
              border: `1.5px solid ${grade.colour}30`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "DM Serif Display, serif",
              fontSize: 18,
              color: grade.colour,
            }}
          >
            {grade.grade}
          </div>
        </div>
      </div>

      {/* Name + role */}
      <div>
        <h3
          style={{
            fontFamily: "DM Serif Display, serif",
            fontSize: 15,
            fontWeight: 400,
            color: "var(--ink-900)",
            margin: "0 0 2px",
            lineHeight: 1.3,
          }}
        >
          {official.full_name}
        </h3>
        <p style={{ fontSize: 12, color: "var(--ink-500)", margin: 0, lineHeight: 1.4 }}>
          {official.assembly}
        </p>
      </div>

      {/* Bottom: assembly type badge + rating count */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto" }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 500,
            padding: "3px 8px",
            borderRadius: 20,
            background: badge.bg,
            color: badge.text,
          }}
        >
          {assemblyTypeShort(official.assembly_type)}
        </span>

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {official.rating_avg_overall !== null ? (
            <>
              <StarIcon size={12} color="var(--gold)" filled />
              <span style={{ fontSize: 13, fontWeight: 600, color: "var(--ink-800)" }}>
                {formatScore(official.rating_avg_overall)}
              </span>
              <span style={{ fontSize: 11, color: "var(--ink-300)" }}>
                ({official.rating_count})
              </span>
            </>
          ) : (
            <span style={{ fontSize: 11, color: "var(--ink-300)" }}>
              {official.rating_count === 0 ? "No ratings yet" : plural(official.rating_count, "rating")}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function StarIcon({
  size = 16,
  color = "var(--gold)",
  filled = false,
}: {
  size?: number;
  color?: string;
  filled?: boolean;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <polygon
        points="8,1.5 9.6,6 14.5,6 10.6,9 12.1,14 8,11 3.9,14 5.4,9 1.5,6 6.4,6"
        fill={filled ? color : "none"}
        stroke={color}
        strokeWidth={filled ? 0 : 1.2}
      />
    </svg>
  );
}

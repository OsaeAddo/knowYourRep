import type { StatsOut } from "@/types";

interface Props {
  stats: StatsOut | null;
}

const ITEMS = (stats: StatsOut | null) => [
  { label: "Officials listed", value: stats?.total_officials ?? 261 },
  { label: "Regions",          value: stats?.regions ?? 16 },
  { label: "Total ratings",    value: stats?.total_ratings ?? 0 },
  { label: "Officials rated",  value: stats?.rated_officials ?? 0 },
];

export default function StatsBar({ stats }: Props) {
  const items = ITEMS(stats);

  return (
    <div
      className="stats-bar"
      style={{
        display: "flex",
        borderBottom: "1px solid var(--ink-200)",
        marginBottom: 28,
        overflowX: "auto",
      }}
    >
      {items.map((item, i) => (
        <div
          key={item.label}
          className="stats-bar-item"
          style={{
            padding: "14px 28px 14px 0",
            marginRight: 28,
            borderRight: i < items.length - 1 ? "1px solid var(--ink-200)" : "none",
            flexShrink: 0,
          }}
        >
          <p
            style={{
              fontFamily: "DM Serif Display, serif",
              fontSize: 26,
              color: "var(--ink-900)",
              margin: 0,
              lineHeight: 1,
            }}
          >
            {item.value.toLocaleString()}
          </p>
          <p style={{ fontSize: 12, color: "var(--ink-400)", margin: "3px 0 0" }}>
            {item.label}
          </p>
        </div>
      ))}
    </div>
  );
}

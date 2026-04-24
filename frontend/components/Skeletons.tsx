export function CardSkeleton() {
  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid var(--ink-200)",
        borderRadius: 10,
        padding: 20,
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <Bone width={48} height={48} radius="50%" />
        <Bone width={36} height={36} radius={8} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <Bone width="80%" height={14} radius={4} />
        <Bone width="60%" height={11} radius={4} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "auto" }}>
        <Bone width={64} height={22} radius={20} />
        <Bone width={48} height={14} radius={4} />
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="page-container profile-content-pad" style={{ maxWidth: 1200, margin: "0 auto", padding: "36px 24px" }}>
      <Bone width={120} height={13} radius={4} style={{ marginBottom: 28 }} />
      <div className="profile-layout" style={{ display: "flex", gap: 28, alignItems: "flex-start" }}>
        <div className="profile-sidebar" style={{ flex: "0 0 260px", display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#fff", border: "1px solid var(--ink-200)", borderRadius: 12, padding: 28 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
              <Bone width={80} height={80} radius="50%" />
              <Bone width="65%" height={18} radius={4} />
              <Bone width="45%" height={13} radius={4} />
              <Bone width={80} height={24} radius={20} />
            </div>
          </div>
          <div style={{ background: "#fff", border: "1px solid var(--ink-200)", borderRadius: 12, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
            {[80, 60, 70].map((w, i) => (
              <Bone key={i} width={`${w}%`} height={13} radius={4} />
            ))}
          </div>
          <Bone width="100%" height={46} radius={6} />
        </div>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ background: "#fff", border: "1px solid var(--ink-200)", borderRadius: 12, padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <Bone width={80} height={11} radius={3} />
                <Bone width={60} height={40} radius={6} />
                <Bone width={100} height={13} radius={4} />
              </div>
              <Bone width={56} height={56} radius={10} />
            </div>
            {[1,2,3].map(i => (
              <div key={i} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <Bone width={80} height={13} radius={4} />
                  <Bone width={28} height={13} radius={4} />
                </div>
                <Bone width="100%" height={6} radius={3} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Bone({
  width,
  height,
  radius,
  style,
}: {
  width: number | string;
  height: number | string;
  radius: number | string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        width,
        height,
        borderRadius: radius,
        background: "linear-gradient(90deg, var(--ink-100) 25%, var(--ink-50) 50%, var(--ink-100) 75%)",
        backgroundSize: "200% 100%",
        animation: "shimmer 1.4s infinite",
        flexShrink: 0,
        ...style,
      }}
    />
  );
}

// Shimmer keyframe is defined in globals.css

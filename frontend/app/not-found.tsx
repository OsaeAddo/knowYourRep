export default function NotFound() {
  return (
    <div style={{ maxWidth: 1200, margin: "100px auto", padding: "0 24px", textAlign: "center" }}>
      <p style={{
        fontFamily: "DM Serif Display, serif",
        fontSize: "clamp(48px, 8vw, 96px)",
        color: "var(--ink-200)",
        margin: "0 0 16px",
        lineHeight: 1,
      }}>
        404
      </p>
      <h1 style={{ fontFamily: "DM Serif Display, serif", fontSize: 24, fontWeight: 400, color: "var(--ink-700)", margin: "0 0 10px" }}>
        Page not found
      </h1>
      <p style={{ fontSize: 14, color: "var(--ink-400)", marginBottom: 28 }}>
        The page you're looking for doesn't exist or has been moved.
      </p>
      <a href="/" className="btn-primary" style={{ display: "inline-flex", textDecoration: "none" }}>
        ← Back to directory
      </a>
    </div>
  );
}

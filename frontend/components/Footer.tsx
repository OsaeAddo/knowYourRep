"use client"

export default function Footer() {
    return (
        <footer style={{ borderTop: "1px solid var(--ink-200)", marginTop: 80, padding: "28px 24px" }}>
            <div
                style={{
                    maxWidth: 1200,
                    margin: "0 auto",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                }}
            >
                <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 15, color: "var(--ink-700)" }}>
                    KnowYourRep
                </span>
                <div style={{ display: "flex", gap: 20 }}>
                    <a href="/terms" style={{ fontSize: 13, color: "var(--ink-500)", textDecoration: "none" }}>Terms</a>
                    <a href="/about" style={{ fontSize: 13, color: "var(--ink-500)", textDecoration: "none" }}>About</a>
                </div>
                <p style={{ fontSize: 12, color: "var(--ink-300)", margin: 0 }}>
                    Data: Ghana Districts / Ministry of Local Government · {new Date().getFullYear()}
                </p>
            </div>
        </footer>
    );
}

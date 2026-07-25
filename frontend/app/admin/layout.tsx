"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

const NAV = [
  { href: "/admin",           label: "Dashboard",  icon: "⬡" },
  { href: "/admin/officials", label: "Officials",   icon: "👤" },
  { href: "/admin/ratings",   label: "Flagged",     icon: "🚩" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [authed, setAuthed] = useState(false);
  const [key, setKey]       = useState("");
  const [error, setError]   = useState(false);
  const [checking, setChecking] = useState(true);
  const pathname = usePathname();
  const router   = useRouter();

  // On mount, check if a key is already saved in sessionStorage
  useEffect(() => {
    const saved = sessionStorage.getItem("admin_key");
    if (saved) {
      verifyKey(saved).then(ok => {
        if (ok) setAuthed(true);
        setChecking(false);
      });
    } else {
      setChecking(false);
    }
  }, []);

  async function verifyKey(k: string): Promise<boolean> {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}/api/v1/admin/regions`,
        { headers: { "X-Admin-Key": k } },
      );
      return res.ok;
    } catch {
      return false;
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(false);
    const ok = await verifyKey(key);
    if (ok) {
      sessionStorage.setItem("admin_key", key);
      setAuthed(true);
    } else {
      setError(true);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem("admin_key");
    setAuthed(false);
    setKey("");
  }

  if (checking) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}>
        <div className="spinner" />
      </div>
    );
  }

  if (!authed) {
    return (
      <div style={{
        minHeight: "100vh", background: "var(--ink-50)",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: 24,
      }}>
        <div style={{
          background: "#fff", border: "1px solid var(--ink-200)",
          borderRadius: 14, padding: "40px 36px",
          width: "100%", maxWidth: 400,
          animation: "fadeUp 0.3s cubic-bezier(0.16,1,0.3,1)",
        }}>
          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 28 }}>
            <span style={{
              width: 30, height: 30, borderRadius: 7, background: "var(--ink-800)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <polygon points="8,1.5 9.6,6 14.5,6 10.6,9 12.1,14 8,11 3.9,14 5.4,9 1.5,6 6.4,6" fill="#f59e0b" />
              </svg>
            </span>
            <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 17, color: "var(--ink-900)" }}>
              KnowYourRep
            </span>
          </div>

          <h1 style={{
            fontFamily: "DM Serif Display, serif", fontSize: 22,
            fontWeight: 400, color: "var(--ink-900)", margin: "0 0 6px",
          }}>
            Admin access
          </h1>
          <p style={{ fontSize: 13, color: "var(--ink-400)", margin: "0 0 28px" }}>
            Enter your admin key to continue.
          </p>

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 500, color: "var(--ink-600)", display: "block", marginBottom: 6 }}>
                Admin key
              </label>
              <input
                className="input"
                type="password"
                placeholder="••••••••••••••••"
                value={key}
                onChange={e => { setKey(e.target.value); setError(false); }}
                autoFocus
                style={error ? { borderColor: "var(--crimson)" } : {}}
              />
              {error && (
                <p style={{ fontSize: 12, color: "var(--crimson)", margin: "5px 0 0" }}>
                  Invalid key. Check your ADMIN_SECRET_KEY.
                </p>
              )}
            </div>
            <button
              className="btn-primary"
              type="submit"
              disabled={!key}
              style={{ justifyContent: "center", opacity: key ? 1 : 0.5 }}
            >
              Sign in
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--ink-50)" }}>

      {/* Sidebar */}
      <aside style={{
        width: 220, flexShrink: 0,
        background: "var(--ink-900)",
        display: "flex", flexDirection: "column",
        position: "sticky", top: 0, height: "100vh",
        overflowY: "auto",
      }}>
        {/* Logo */}
        <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <a href="/" style={{ display: "flex", alignItems: "center", gap: 8, textDecoration: "none", marginBottom: 4 }}>
            <span style={{
              width: 26, height: 26, borderRadius: 6, background: "rgba(255,255,255,0.1)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <polygon points="8,1.5 9.6,6 14.5,6 10.6,9 12.1,14 8,11 3.9,14 5.4,9 1.5,6 6.4,6" fill="#f59e0b" />
              </svg>
            </span>
            <span style={{ fontFamily: "DM Serif Display, serif", fontSize: 15, color: "#fff" }}>
              KnowYourRep
            </span>
          </a>
          <span style={{
            fontSize: 10, fontWeight: 600, letterSpacing: "0.1em",
            textTransform: "uppercase", color: "rgba(255,255,255,0.35)",
            paddingLeft: 2,
          }}>
            Admin
          </span>
        </div>

        {/* Nav */}
        <nav style={{ padding: "12px 10px", flex: 1 }}>
          {NAV.map(item => {
            const active = pathname === item.href ||
              (item.href !== "/admin" && pathname.startsWith(item.href));
            return (
              <a
                key={item.href}
                href={item.href}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "9px 12px", borderRadius: 7, marginBottom: 2,
                  textDecoration: "none", fontSize: 13, fontWeight: 500,
                  background: active ? "rgba(255,255,255,0.1)" : "transparent",
                  color: active ? "#fff" : "rgba(255,255,255,0.5)",
                  transition: "background 0.12s, color 0.12s",
                }}
              >
                <span style={{ fontSize: 14 }}>{item.icon}</span>
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Bottom: logout + public link */}
        <div style={{ padding: "12px 10px 20px", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <a
            href="/"
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "8px 12px", borderRadius: 7, marginBottom: 4,
              textDecoration: "none", fontSize: 12,
              color: "rgba(255,255,255,0.4)",
            }}
          >
            ← Public site
          </a>
          <button
            onClick={handleLogout}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              width: "100%", padding: "8px 12px", borderRadius: 7,
              background: "none", border: "none", cursor: "pointer",
              fontSize: 12, color: "rgba(255,255,255,0.4)",
              fontFamily: "inherit", textAlign: "left",
            }}
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <main style={{ flex: 1, padding: "32px 32px 60px" }}>
          {children}
        </main>
      </div>
    </div>
  );
}

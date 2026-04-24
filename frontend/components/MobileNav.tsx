"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/",      label: "Directory" },
  { href: "/about", label: "About" },
  { href: "/terms", label: "Terms" },
];

export default function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close drawer on route change
  useEffect(() => { setOpen(false); }, [pathname]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <header
        style={{
          background: "#fff",
          borderBottom: "1px solid var(--ink-200)",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            padding: "0 20px",
            height: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Logo */}
          <a
            href="/"
            style={{ display: "flex", alignItems: "center", gap: 9, textDecoration: "none" }}
          >
            <span
              style={{
                width: 30, height: 30, borderRadius: 7,
                background: "var(--ink-800)",
                display: "flex", alignItems: "center", justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <StarIcon />
            </span>
            <span
              style={{
                fontFamily: "DM Serif Display, serif",
                fontSize: 18,
                color: "var(--ink-900)",
                letterSpacing: "-0.3px",
              }}
            >
              KnowYourRep
            </span>
          </a>

          {/* Desktop nav links */}
          <nav className="nav-desktop-links" style={{ alignItems: "center", gap: 24 }}>
            {NAV_LINKS.map(link => (
              <a
                key={link.href}
                href={link.href}
                style={{
                  fontSize: 14,
                  fontWeight: 500,
                  textDecoration: "none",
                  color: pathname === link.href ? "var(--ink-900)" : "var(--ink-500)",
                  borderBottom: pathname === link.href ? "2px solid var(--gold)" : "2px solid transparent",
                  paddingBottom: 2,
                  transition: "color 0.12s",
                }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Hamburger — hidden on desktop via CSS */}
          <button
            className="nav-hamburger"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            style={{
              display: "none", // overridden by CSS on mobile/tablet
              alignItems: "center",
              justifyContent: "center",
              width: 40, height: 40,
              borderRadius: 8,
              border: "1.5px solid var(--ink-200)",
              background: "none",
              cursor: "pointer",
              gap: 0,
            }}
          >
            <HamburgerIcon />
          </button>
        </div>
      </header>

      {/* Drawer overlay */}
      {open && (
        <div
          className="mobile-nav-overlay"
          style={{ display: "block" }}
          onClick={() => setOpen(false)}
        />
      )}

      {/* Drawer */}
      {open && (
        <div className="mobile-nav-drawer">
          {/* Drawer header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 28,
            }}
          >
            <span
              style={{
                fontFamily: "DM Serif Display, serif",
                fontSize: 17,
                color: "var(--ink-900)",
              }}
            >
              Menu
            </span>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              style={{
                background: "none", border: "none",
                cursor: "pointer", fontSize: 24,
                color: "var(--ink-400)", lineHeight: 1,
                padding: 4,
              }}
            >
              ×
            </button>
          </div>

          {/* Nav links */}
          {NAV_LINKS.map(link => (
            <a
              key={link.href}
              href={link.href}
              style={{
                display: "block",
                padding: "13px 14px",
                borderRadius: 8,
                textDecoration: "none",
                fontSize: 16,
                fontWeight: pathname === link.href ? 500 : 400,
                color: pathname === link.href ? "var(--ink-900)" : "var(--ink-600)",
                background: pathname === link.href ? "var(--ink-100)" : "transparent",
                marginBottom: 2,
              }}
            >
              {link.label}
            </a>
          ))}

          {/* Ghana flag accent at bottom of drawer */}
          <div className="flag-stripe" style={{ marginTop: "auto", borderRadius: 2 }} />
        </div>
      )}
    </>
  );
}

function StarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <polygon
        points="8,1.5 9.6,6 14.5,6 10.6,9 12.1,14 8,11 3.9,14 5.4,9 1.5,6 6.4,6"
        fill="#f59e0b"
      />
    </svg>
  );
}

function HamburgerIcon() {
  return (
    <svg width="18" height="14" viewBox="0 0 18 14" fill="none">
      <path d="M1 1h16M1 7h16M1 13h16" stroke="var(--ink-700)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

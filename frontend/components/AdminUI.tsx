import React from "react";


export function PageHeader({
  title, subtitle, action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "flex-start",
      marginBottom: 28, flexWrap: "wrap", gap: 12,
    }}>
      <div>
        <h1 style={{
          fontFamily: "DM Serif Display, serif", fontSize: 26, fontWeight: 400,
          color: "var(--ink-900)", margin: "0 0 3px",
        }}>
          {title}
        </h1>
        {subtitle && <p style={{ fontSize: 13, color: "var(--ink-400)", margin: 0 }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}


export function ErrorBanner({ message }: { message: string }) {
  return (
    <div style={{
      background: "#fff1f2", border: "1px solid #fecdd3", borderRadius: 8,
      padding: "11px 16px", marginBottom: 20, fontSize: 13, color: "#9f1239",
    }}>
      {message}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div style={{
      background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8,
      padding: "11px 16px", marginBottom: 20, fontSize: 13, color: "#15803d",
    }}>
      {message}
    </div>
  );
}


export function Field({
  label, required, hint, error, children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{
        fontSize: 12, fontWeight: 600,
        color: "var(--ink-600)", letterSpacing: "0.01em",
      }}>
        {label}
        {required && <span style={{ color: "var(--crimson)", marginLeft: 2 }}>*</span>}
      </label>
      {children}
      {hint && !error && <p style={{ fontSize: 11, color: "var(--ink-300)", margin: 0 }}>{hint}</p>}
      {error && <p style={{ fontSize: 11, color: "var(--crimson)", margin: 0 }}>{error}</p>}
    </div>
  );
}


export function Table({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: "#fff", border: "1px solid var(--ink-200)", borderRadius: 10, overflow: "hidden" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        {children}
      </table>
    </div>
  );
}

export function Th({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return (
    <th style={{
      padding: "10px 16px",
      textAlign: right ? "right" : "left",
      fontSize: 11, fontWeight: 600,
      color: "var(--ink-400)",
      textTransform: "uppercase", letterSpacing: "0.06em",
      background: "var(--ink-50)",
      borderBottom: "1px solid var(--ink-200)",
      whiteSpace: "nowrap",
    }}>
      {children}
    </th>
  );
}

export function Td({
  children, right, muted, mono,
}: {
  children: React.ReactNode;
  right?: boolean;
  muted?: boolean;
  mono?: boolean;
}) {
  return (
    <td style={{
      padding: "12px 16px",
      textAlign: right ? "right" : "left",
      fontSize: 13,
      color: muted ? "var(--ink-400)" : "var(--ink-700)",
      fontFamily: mono ? "monospace" : "inherit",
      borderBottom: "1px solid var(--ink-100)",
      verticalAlign: "middle",
    }}>
      {children}
    </td>
  );
}


export function Badge({
  label, colour,
}: {
  label: string;
  colour: "green" | "blue" | "amber" | "red" | "gray";
}) {
  const map = {
    green: { bg: "#dcfce7", text: "#166534" },
    blue:  { bg: "#dbeafe", text: "#1e40af" },
    amber: { bg: "#fef3c7", text: "#92400e" },
    red:   { bg: "#fee2e2", text: "#991b1b" },
    gray:  { bg: "var(--ink-100)", text: "var(--ink-500)" },
  };
  const s = map[colour];
  return (
    <span style={{
      fontSize: 11, fontWeight: 500,
      padding: "3px 8px", borderRadius: 20,
      background: s.bg, color: s.text,
      whiteSpace: "nowrap",
    }}>
      {label}
    </span>
  );
}


export function ConfirmDialog({
  message, onConfirm, onCancel, danger,
}: {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(26,23,20,0.5)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 200, padding: 20, animation: "fadeIn 0.15s ease",
    }}>
      <div style={{
        background: "#fff", borderRadius: 12, padding: "28px 28px 24px",
        maxWidth: 380, width: "100%",
        animation: "fadeUp 0.2s cubic-bezier(0.16,1,0.3,1)",
      }}>
        <p style={{ fontSize: 15, color: "var(--ink-800)", margin: "0 0 24px", lineHeight: 1.55 }}>
          {message}
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button className="btn-outline" onClick={onCancel} style={{ padding: "8px 16px" }}>
            Cancel
          </button>
          <button
            onClick={onConfirm}
            style={{
              padding: "8px 18px", borderRadius: 6, border: "none", cursor: "pointer",
              fontSize: 14, fontWeight: 500, fontFamily: "inherit",
              background: danger ? "var(--crimson)" : "var(--ink-800)",
              color: "#fff",
            }}
          >
            {danger ? "Delete" : "Confirm"}
          </button>
        </div>
      </div>
    </div>
  );
}


export function EmptyState({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div style={{ textAlign: "center", padding: "52px 20px", color: "var(--ink-400)" }}>
      <p style={{ fontFamily: "DM Serif Display, serif", fontSize: 18, color: "var(--ink-500)", margin: "0 0 6px" }}>
        {message}
      </p>
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}


export function CenteredSpinner() {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "60px 0" }}>
      <div className="spinner" />
    </div>
  );
}

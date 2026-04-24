"use client";

interface Props {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, pageSize, total, onChange }: Props) {
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;

  const pages: (number | "...")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("...");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 40 }}>
      <PageBtn
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        label="←"
      />
      {pages.map((p, i) =>
        p === "..." ? (
          <span key={`ellipsis-${i}`} style={{ color: "var(--ink-300)", padding: "0 4px", fontSize: 14 }}>…</span>
        ) : (
          <PageBtn
            key={p}
            onClick={() => onChange(p as number)}
            active={p === page}
            label={String(p)}
          />
        )
      )}
      <PageBtn
        onClick={() => onChange(page + 1)}
        disabled={page === totalPages}
        label="→"
      />
    </div>
  );
}

function PageBtn({
  onClick,
  disabled,
  active,
  label,
}: {
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="pagination-page-btn"
      style={{
        width: 36,
        height: 36,
        border: active ? "1.5px solid var(--ink-800)" : "1.5px solid var(--ink-200)",
        borderRadius: 6,
        background: active ? "var(--ink-800)" : "#fff",
        color: active ? "#fff" : disabled ? "var(--ink-300)" : "var(--ink-700)",
        fontSize: 14,
        fontFamily: "inherit",
        fontWeight: active ? 600 : 400,
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "all 0.12s",
      }}
    >
      {label}
    </button>
  );
}

"use client";

import { useEffect, useState } from "react";
import type { AdminRegion, OfficialCreate } from "@/types";
import { adminFetchRegions } from "@/lib/adminApi";
import { Field, ErrorBanner, SuccessBanner } from "@/components/AdminUI";

export type FormValues = OfficialCreate;

const ASSEMBLY_TYPES = ["Metropolitan", "Municipal", "District"] as const;

const TITLES: Record<string, string> = {
  Metropolitan: "Metropolitan Chief Executive",
  Municipal:    "Municipal Chief Executive",
  District:     "District Chief Executive",
};

interface Props {
  initial?: Partial<FormValues>;
  onSubmit: (values: FormValues) => Promise<void>;
  submitLabel: string;
  successMessage?: string;
}

interface Errors {
  full_name?: string;
  assembly?: string;
  assembly_type?: string;
  region_id?: string;
}

function validate(v: Partial<FormValues>): Errors {
  const e: Errors = {};
  if (!v.full_name?.trim())    e.full_name    = "Name is required";
  if (!v.assembly?.trim())     e.assembly     = "Assembly name is required";
  if (!v.assembly_type)        e.assembly_type = "Assembly type is required";
  if (!v.region_id)            e.region_id    = "Region is required";
  return e;
}

export default function OfficialForm({ initial, onSubmit, submitLabel, successMessage }: Props) {
  const [regions, setRegions]   = useState<AdminRegion[]>([]);
  const [values, setValues]     = useState<Partial<FormValues>>({
    full_name:     "",
    title:         "",
    assembly:      "",
    assembly_type: "District",
    region_id:     undefined,
    date_appointed: "",
    photo_url:     "",
    is_active:     true,
    notes:         "",
    ...initial,
  });
  const [errors, setErrors]     = useState<Errors>({});
  const [loading, setLoading]   = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [success, setSuccess]   = useState<string | null>(null);

  useEffect(() => {
    adminFetchRegions()
      .then(setRegions)
      .catch(() => setApiError("Could not load regions"));
  }, []);

  // Auto-fill title when assembly type changes
  function handleTypeChange(type: typeof ASSEMBLY_TYPES[number]) {
    setValues(v => ({ ...v, assembly_type: type, title: TITLES[type] }));
  }

  function set(field: keyof FormValues, value: unknown) {
    setValues(v => ({ ...v, [field]: value }));
    if (errors[field as keyof Errors]) {
      setErrors(e => ({ ...e, [field]: undefined }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSuccess(null);
    setApiError(null);

    const errs = validate(values);
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setLoading(true);
    try {
      await onSubmit({
        full_name:      values.full_name!.trim(),
        title:          values.title?.trim() || TITLES[values.assembly_type!],
        assembly:       values.assembly!.trim(),
        assembly_type:  values.assembly_type!,
        region_id:      Number(values.region_id),
        date_appointed: values.date_appointed?.trim() || undefined,
        photo_url:      values.photo_url?.trim() || undefined,
        is_active:      values.is_active ?? true,
        notes:          values.notes?.trim() || undefined,
      });
      setSuccess(successMessage ?? "Saved successfully");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: unknown) {
      setApiError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 640 }}>
      {apiError && <ErrorBanner message={apiError} />}
      {success  && <SuccessBanner message={success} />}

      {/* Card: core info */}
      <FormCard title="Core information">
        <Field label="Full name" required error={errors.full_name}>
          <input
            className="input"
            value={values.full_name}
            onChange={e => set("full_name", e.target.value)}
            placeholder="e.g. Richard Ofori-Agyeman Boadi"
          />
        </Field>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <Field label="Assembly type" required error={errors.assembly_type}>
            <select
              className="select"
              value={values.assembly_type}
              onChange={e => handleTypeChange(e.target.value as typeof ASSEMBLY_TYPES[number])}
            >
              {ASSEMBLY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>

          <Field label="Region" required error={errors.region_id}>
            <select
              className="select"
              value={values.region_id ?? ""}
              onChange={e => set("region_id", Number(e.target.value))}
            >
              <option value="">Select region…</option>
              {regions.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </Field>
        </div>

        <Field label="Assembly / district name" required error={errors.assembly}
          hint="Full official name, e.g. 'Kumasi Metropolitan Assembly'">
          <input
            className="input"
            value={values.assembly}
            onChange={e => set("assembly", e.target.value)}
            placeholder="e.g. Kumasi Metropolitan Assembly"
          />
        </Field>

        <Field label="Title" hint="Auto-filled from assembly type — change only if needed">
          <input
            className="input"
            value={values.title}
            onChange={e => set("title", e.target.value)}
            placeholder={TITLES[values.assembly_type ?? "District"]}
          />
        </Field>
      </FormCard>

      {/* Card: additional details */}
      <FormCard title="Additional details">
        <Field label="Date appointed" hint="Year or full date, e.g. '2025' or 'March 2025'">
          <input
            className="input"
            value={values.date_appointed}
            onChange={e => set("date_appointed", e.target.value)}
            placeholder="2025"
          />
        </Field>

        <Field label="Photo URL" hint="Direct link to a public image (HTTPS). Leave blank to use the initials avatar.">
          <input
            className="input"
            type="url"
            value={values.photo_url}
            onChange={e => set("photo_url", e.target.value)}
            placeholder="https://example.com/photo.jpg"
          />
        </Field>

        <Field label="Notes" hint="Internal notes or context — not shown publicly">
          <textarea
            className="input"
            rows={3}
            value={values.notes}
            onChange={e => set("notes", e.target.value)}
            placeholder="e.g. Nominee pending confirmation"
            style={{ resize: "vertical", fontFamily: "inherit" }}
          />
        </Field>
      </FormCard>

      {/* Card: status */}
      <FormCard title="Status">
        <label style={{
          display: "flex", alignItems: "center", gap: 12,
          cursor: "pointer", userSelect: "none",
        }}>
          <div
            onClick={() => set("is_active", !values.is_active)}
            style={{
              width: 40, height: 22, borderRadius: 11,
              background: values.is_active ? "var(--forest)" : "var(--ink-300)",
              position: "relative", transition: "background 0.2s", cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <div style={{
              position: "absolute", top: 3, left: values.is_active ? 21 : 3,
              width: 16, height: 16, borderRadius: "50%",
              background: "#fff", transition: "left 0.2s",
              boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
            }} />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: "var(--ink-800)" }}>
              {values.is_active ? "Active" : "Inactive"}
            </p>
            <p style={{ margin: 0, fontSize: 12, color: "var(--ink-400)" }}>
              {values.is_active
                ? "Visible in the public directory"
                : "Hidden from the public directory"}
            </p>
          </div>
        </label>
      </FormCard>

      {/* Actions */}
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 4 }}>
        <button
          className="btn-primary"
          type="submit"
          disabled={loading}
          style={{ opacity: loading ? 0.6 : 1 }}
        >
          {loading ? <><span className="spinner" style={{ width: 15, height: 15 }} /> Saving…</> : submitLabel}
        </button>
        <a href="/admin/officials" className="btn-outline" style={{ textDecoration: "none" }}>
          Cancel
        </a>
      </div>
    </form>
  );
}

function FormCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      background: "#fff", border: "1px solid var(--ink-200)",
      borderRadius: 10, padding: "22px 24px", marginBottom: 16,
    }}>
      <h2 style={{
        fontFamily: "DM Serif Display, serif", fontSize: 16, fontWeight: 400,
        color: "var(--ink-700)", margin: "0 0 18px",
        paddingBottom: 12, borderBottom: "1px solid var(--ink-100)",
      }}>
        {title}
      </h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {children}
      </div>
    </div>
  );
}

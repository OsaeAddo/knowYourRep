"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import type { OfficialDetail } from "@/types";
import { adminFetchOfficial, adminUpdateOfficial, APIError } from "@/lib/adminApi";
import OfficialForm, { FormValues } from "@/components/OfficialForm";
import { PageHeader, ErrorBanner, SuccessBanner, CenteredSpinner } from "@/components/AdminUI";

export default function EditOfficialPage() {
  const params       = useParams();
  const searchParams = useSearchParams();
  const id           = Number(params.id);

  const [official, setOfficial] = useState<OfficialDetail | null>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);

  // Show "created" banner when redirected from the new page
  const justCreated = searchParams.get("created") === "1";

  useEffect(() => {
    adminFetchOfficial(id)
      .then(setOfficial)
      .catch(e => setError(e instanceof APIError ? e.message : "Official not found"))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleSubmit(values: FormValues) {
    await adminUpdateOfficial(id, values);
    // Reload so the form reflects what's now in the DB
    const updated = await adminFetchOfficial(id);
    setOfficial(updated);
  }

  if (loading) return <CenteredSpinner />;

  if (error || !official) {
    return (
      <>
        <PageHeader title="Edit official" />
        <ErrorBanner message={error ?? "Official not found"} />
        <a href="/admin/officials" className="btn-outline" style={{ textDecoration: "none" }}>
          ← Back to officials
        </a>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Edit official"
        subtitle={official.full_name}
        action={
          <div style={{ display: "flex", gap: 10 }}>
            <a
              href={`/official/${official.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline"
              style={{ textDecoration: "none", fontSize: 13 }}
            >
              View public profile ↗
            </a>
            <a href="/admin/officials" className="btn-outline" style={{ textDecoration: "none" }}>
              ← Back
            </a>
          </div>
        }
      />

      {justCreated && (
        <SuccessBanner message={`${official.full_name} was created successfully. You can continue editing below.`} />
      )}

      <OfficialForm
        initial={{
          full_name:      official.full_name,
          title:          official.title,
          assembly:       official.assembly,
          assembly_type:  official.assembly_type,
          region_id:      official.region.id,
          date_appointed: official.date_appointed ?? "",
          photo_url:      official.photo_url ?? "",
          is_active:      official.is_active,
          notes:          official.notes ?? "",
        }}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        successMessage="Changes saved successfully"
      />
    </>
  );
}

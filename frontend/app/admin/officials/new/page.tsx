"use client";

import { useRouter } from "next/navigation";
import { adminCreateOfficial } from "@/lib/adminApi";
import OfficialForm, { FormValues } from "@/components/OfficialForm";
import { PageHeader } from "@/components/AdminUI";

export default function NewOfficialPage() {
  const router = useRouter();

  async function handleSubmit(values: FormValues) {
    const created = await adminCreateOfficial(values);
    // Redirect to edit page after creation so user can keep making changes
    router.push(`/admin/officials/${created.id}/edit?created=1`);
  }

  return (
    <>
      <PageHeader
        title="Add official"
        subtitle="Create a new MMDCE profile"
        action={
          <a href="/admin/officials" className="btn-outline" style={{ textDecoration: "none" }}>
            ← Back to officials
          </a>
        }
      />
      <OfficialForm
        onSubmit={handleSubmit}
        submitLabel="Create official"
        successMessage="Official created successfully"
      />
    </>
  );
}

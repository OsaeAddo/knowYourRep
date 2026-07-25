import type {
  AdminRegion,
  OfficialCreate,
  OfficialDetail,
  OfficialUpdate,
  PaginatedFlaggedRatings,
  PaginatedOfficials,
  Rating,
} from "@/types";
import { APIError } from "@/lib/api";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const V1 = `${BASE}/api/v1`;

// Re-export APIError so admin pages can import from one place
export { APIError };

function getKey(): string {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem("admin_key") ?? "";
}

async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const key = getKey();
  const res = await fetch(`${V1}${path}`, {
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Key": key,
      ...init?.headers,
    },
    ...init,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new APIError(res.status, error.detail ?? "Unknown error");
  }

  return res.json() as Promise<T>;
}

// ── Officials ──────────────────────────────────────────────────────────────

export async function adminFetchOfficials(
  page = 1,
  pageSize = 25,
  search = "",
): Promise<PaginatedOfficials> {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
  });
  if (search) params.set("search", search);
  return adminFetch<PaginatedOfficials>(`/officials?${params}`);
}

export async function adminFetchOfficial(id: number): Promise<OfficialDetail> {
  return adminFetch<OfficialDetail>(`/officials/${id}`);
}

export async function adminCreateOfficial(
  payload: OfficialCreate,
): Promise<OfficialDetail> {
  return adminFetch<OfficialDetail>("/admin/officials", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateOfficial(
  id: number,
  payload: OfficialUpdate,
): Promise<OfficialDetail> {
  return adminFetch<OfficialDetail>(`/admin/officials/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteOfficial(id: number): Promise<void> {
  await adminFetch(`/admin/officials/${id}`, { method: "DELETE" });
}

// ── Regions ────────────────────────────────────────────────────────────────

export async function adminFetchRegions(): Promise<AdminRegion[]> {
  return adminFetch<AdminRegion[]>("/admin/regions");
}

export async function adminCreateRegion(name: string): Promise<AdminRegion> {
  return adminFetch<AdminRegion>(`/admin/regions?name=${encodeURIComponent(name)}`, {
    method: "POST",
  });
}

// ── Ratings moderation ─────────────────────────────────────────────────────

export async function adminFetchFlaggedRatings(
  page = 1,
): Promise<PaginatedFlaggedRatings> {
  return adminFetch<PaginatedFlaggedRatings>(
    `/admin/ratings/flagged?page=${page}&page_size=20`,
  );
}

export async function adminFlagRating(
  id: number,
  isFlagged: boolean,
  reason?: string,
): Promise<Rating> {
  return adminFetch<Rating>(`/admin/ratings/${id}/flag`, {
    method: "PATCH",
    body: JSON.stringify({ is_flagged: isFlagged, flag_reason: reason ?? null }),
  });
}

export async function adminDeleteRating(id: number): Promise<void> {
  await adminFetch(`/admin/ratings/${id}`, { method: "DELETE" });
}

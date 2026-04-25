import type {
  OfficialDetail,
  OfficialSummary,
  OfficialsFilters,
  PaginatedOfficials,
  PaginatedRatings,
  RatingCreate,
  Rating,
  StatsOut,
} from "@/types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const V1 = `${BASE}/api/v1`;

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${V1}${path}`, {
    headers: { "Content-Type": "application/json", ...init?.headers },
    ...init,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: res.statusText }));
    throw new APIError(res.status, error.detail ?? "Unknown error");
  }

  return res.json() as Promise<T>;
}

export class APIError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "APIError";
  }
}

// ── Officials ──────────────────────────────────────────────────────────────

export async function fetchOfficials(
  filters: Partial<OfficialsFilters> = {},
): Promise<PaginatedOfficials> {
  const params = new URLSearchParams();
  if (filters.page)          params.set("page", String(filters.page));
  if (filters.page_size)     params.set("page_size", String(filters.page_size));
  if (filters.region)        params.set("region", filters.region);
  if (filters.assembly_type) params.set("assembly_type", filters.assembly_type);
  if (filters.search)        params.set("search", filters.search);
  if (filters.sort_by)       params.set("sort_by", filters.sort_by);
  const qs = params.toString();
  return apiFetch<PaginatedOfficials>(`/officials${qs ? `?${qs}` : ""}`);
}

export async function fetchOfficial(id: number): Promise<OfficialDetail> {
  return apiFetch<OfficialDetail>(`/officials/${id}`);
}

export async function fetchRegions(): Promise<string[]> {
  return apiFetch<string[]>("/officials/regions");
}

export async function fetchStats(): Promise<StatsOut> {
  return apiFetch<StatsOut>("/officials/stats");
}

// ── Ratings ────────────────────────────────────────────────────────────────

export async function fetchRatings(
  officialId: number,
  page = 1,
): Promise<PaginatedRatings> {
  return apiFetch<PaginatedRatings>(
    `/officials/${officialId}/ratings?page=${page}&page_size=10`,
  );
}

export async function submitRating(
  officialId: number,
  payload: RatingCreate,
): Promise<Rating> {
  return apiFetch<Rating>(`/officials/${officialId}/ratings`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

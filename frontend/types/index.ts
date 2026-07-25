// Mirrors app/schemas/schemas.py from the FastAPI backend

export interface Region {
  id: number;
  name: string;
}

export interface OfficialSummary {
  id: number;
  full_name: string;
  title: string;
  assembly: string;
  assembly_type: "Metropolitan" | "Municipal" | "District";
  region: Region;
  photo_url: string | null;
  is_active: boolean;
  rating_count: number;
  rating_avg_overall: number | null;
}

export interface OfficialDetail extends OfficialSummary {
  date_appointed: string | null;
  notes: string | null;
  rating_avg_development: number | null;
  rating_avg_visibility: number | null;
  rating_avg_responsiveness: number | null;
  created_at: string;
  updated_at: string;
}

export interface Rating {
  id: number;
  official_id: number;
  score_overall: number;
  score_development: number | null;
  score_visibility: number | null;
  score_responsiveness: number | null;
  comment: string | null;
  is_flagged: boolean;
  country_code: string | null;
  created_at: string;
  flag_reason: string;
}

export interface RatingCreate {
  score_overall: number;
  score_development?: number;
  score_visibility?: number;
  score_responsiveness?: number;
  comment?: string;
}

export interface PaginatedOfficials {
  total: number;
  page: number;
  page_size: number;
  results: OfficialSummary[];
}

export interface PaginatedRatings {
  total: number;
  page: number;
  page_size: number;
  results: Rating[];
}

export interface StatsOut {
  total_officials: number;
  total_ratings: number;
  rated_officials: number;
  regions: number;
  by_region: Record<string, number>;
  by_assembly_type: Record<string, number>;
}

export type SortBy = "name" | "rating" | "rating_count";
export type AssemblyType = "Metropolitan" | "Municipal" | "District" | "";

export interface OfficialsFilters {
  page: number;
  page_size: number;
  region: string;
  assembly_type: AssemblyType;
  search: string;
  sort_by: SortBy;
}


// ── Admin types ────────────────────────────────────────────────────────────

export interface AdminRegion {
  id: number;
  name: string;
}

export interface OfficialCreate {
  full_name: string;
  title: string;
  assembly: string;
  assembly_type: "Metropolitan" | "Municipal" | "District";
  region_id: number;
  date_appointed?: string;
  photo_url?: string;
  is_active: boolean;
  notes?: string;
}

export interface OfficialUpdate {
  full_name?: string;
  title?: string;
  assembly?: string;
  assembly_type?: "Metropolitan" | "Municipal" | "District";
  region_id?: number;
  date_appointed?: string;
  photo_url?: string;
  is_active?: boolean;
  notes?: string;
}

export interface PaginatedFlaggedRatings {
  total: number;
  page: number;
  page_size: number;
  results: Rating[];
}

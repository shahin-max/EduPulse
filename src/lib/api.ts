/**
 * Thin client for the EduPulse API (the NestJS app in ../Edupulse-api).
 * Base URL comes from NEXT_PUBLIC_API_URL, e.g. http://localhost:34567/api/v1
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:34567/api/v1").replace(/\/+$/, "");

export type RoleCode = "ADMIN" | "FACULTY" | "STUDENT";
/**
 * Roles as the API reports them. BRANCH_ADMIN is not a stored role: the API adds it for someone who
 * runs one or more branches without the global ADMIN role (head office). Both use the admin portal.
 */
export type AccessRole = RoleCode | "BRANCH_ADMIN";

/** A branch as GET /auth/me (admin_branches) and list responses name it. */
export type BranchRef = { id: number; code: string; name: string };

/** Mirrors SafeUser in the API (field names are snake_case, ids are numbers). */
export type User = {
  id: number;
  public_id: string;
  full_name: string;
  email: string | null;
  mobile: string | null;
  status: string;
  email_verified_at: string | null;
  mobile_verified_at: string | null;
  last_login_at: string | null;
  /** Public Cloudinary URL of the profile photo. */
  photo_url?: string | null;
  created_at: string;
  roles: AccessRole[];
  /** GET /auth/me only: true for head office (the global ADMIN role). */
  is_head_office?: boolean;
  /** GET /auth/me only: the branches a branch admin runs (empty for head office). */
  admin_branches?: BranchRef[];
};

export type AuthTokens = {
  tokenType: "Bearer";
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  user: User;
};

export type RegisterInput = {
  fullName: string;
  email?: string;
  mobile?: string;
  password: string;
  grade?: string;
  schoolName?: string;
  guardianName?: string;
  guardianMobile?: string;
};

export type LoginInput = { login: string; password: string };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

/** Nest errors look like { statusCode, message: string | string[], error }. */
async function toError(response: Response): Promise<ApiError> {
  let message = `Request failed (${response.status})`;
  try {
    const body = await response.json();
    if (Array.isArray(body?.message)) message = body.message.join(". ");
    else if (typeof body?.message === "string") message = body.message;
  } catch {}
  if (response.status === 429) message = "Too many attempts. Please wait a minute and try again.";
  return new ApiError(response.status, message);
}

export async function request<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const { token, headers, ...rest } = init;
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: {
        // JSON bodies are strings; FormData (file uploads) needs the browser's own multipart header.
        ...(typeof rest.body === "string" ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Please check your connection and try again.");
  }
  if (!response.ok) throw await toError(response);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

/** The file name from a Content-Disposition header (`filename*=UTF-8''...` preferred), or null. */
function dispositionFilename(header: string | null): string | null {
  if (!header) return null;
  const encoded = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header);
  if (encoded) {
    try { return decodeURIComponent(encoded[1].trim().replace(/^"|"$/g, "")); } catch {}
  }
  const plain = /filename\s*=\s*("([^"]*)"|[^;]+)/i.exec(header);
  const name = (plain?.[2] ?? plain?.[1])?.trim();
  // Never let a server-sent name point outside the downloads folder.
  return name ? name.replace(/[\\/]/g, "_") : null;
}

/**
 * Downloads an authenticated file (e.g. a CSV export) and saves it in the browser under the name from
 * Content-Disposition, or `fallbackName`. Resolves to the saved file name; API errors throw ApiError.
 */
export async function downloadFile(path: string, token: string, fallbackName: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Please check your connection and try again.");
  }
  if (!response.ok) throw await toError(response);
  const filename = dispositionFilename(response.headers.get("content-disposition")) ?? fallbackName;
  const url = URL.createObjectURL(await response.blob());
  const link = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export const authApi = {
  register: (input: RegisterInput) => request<AuthTokens>("/auth/register", { method: "POST", body: JSON.stringify(input) }),
  login: (input: LoginInput) => request<AuthTokens>("/auth/login", { method: "POST", body: JSON.stringify(input) }),
  refresh: (refreshToken: string) => request<AuthTokens>("/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken }) }),
  me: (token: string) => request<User>("/auth/me", { token }),
  logout: (token: string) => request<void>("/auth/logout", { method: "POST", token }),
  resetPassword: (token: string, newPassword: string) => request<void>("/auth/password/reset", { method: "POST", body: JSON.stringify({ token, newPassword }) }),
  /** Always answers with the same message, whether or not the account exists. */
  forgotPassword: (login: string) => request<{ message: string }>("/auth/password/forgot", { method: "POST", body: JSON.stringify({ login }) }),
  confirmVerification: (token: string) => request<unknown>("/auth/verify/confirm", { method: "POST", body: JSON.stringify({ token }) }),
};

// ---------------------------------------------------------------- public website data

/** A published course (GET /courses). */
export type ApiCourse = { id: number; code: string; slug: string; title: string; description: string | null; sort_order: number };

/** A PLANNED or ACTIVE batch of a published course, as visitors see it (GET /batches). */
export type ApiBatch = {
  id: number;
  code: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  status: string;
  seatsAvailable: number | null;
  courses: { id: number; slug: string; title: string };
  branches: { id: number; code: string; name: string } | null;
  faculty: { userId: number; fullName: string; subject: { id: number; name: string } }[];
};

/** A faculty member's public profile (GET /faculty). batch_faculty lists a subject once per batch. */
export type ApiFaculty = {
  user_id: number;
  qualification: string | null;
  specialization: string | null;
  biography: string | null;
  /** Subject chips an admin set for the website; null to use the batch subjects. */
  display_subjects: string[] | null;
  users: { full_name: string; photo_url: string | null };
  batch_faculty: { subjects: { name: string } }[];
};

/** The subject chips on a teacher's website card: the ones an admin set, otherwise the subjects they teach in batches. */
export function teacherSubjects(teacher: ApiFaculty): string[] {
  if (Array.isArray(teacher.display_subjects) && teacher.display_subjects.length) return teacher.display_subjects;
  return [...new Set(teacher.batch_faculty.map(b => b.subjects.name))];
}

/**
 * The teachers an admin picked in Admin → Website → Faculty, in that order. Only these are shown on
 * the website; a picked teacher who is no longer active is skipped.
 */
export function pickedTeachers(teachers: ApiFaculty[], userIds: number[]): ApiFaculty[] {
  return userIds.map(id => teachers.find(t => t.user_id === id)).filter((t): t is ApiFaculty => !!t);
}

/** Toppers of one finished test (GET /exams/public/leaderboards): first name and initial only. */
export type PublicLeaderboard = {
  id: number; title: string; course: string; held_on: string | null; students: number;
  entries: { rank: number; name: string; score: string; max_score: string; percentage: string }[];
};

export type ApiContent = { content_key: string; title: string | null; body: string | null; sort_order: number };

export type Paginated<T> = { data: T[]; meta: { page: number; limit: number; total: number; totalPages: number } };

/** `branchId`: the visitor's preferred branch; omitted, the API picks the only active branch or head office routes it. */
export type EnquiryInput = { studentName: string; mobile: string; email?: string; interestedCourseId?: number; message?: string; source?: string; branchId?: number };

/** An active branch as visitors see it (GET /branches/public, sorted by name). */
export type PublicBranch = { id: number; code: string; name: string; address: string | null; city: string | null; phone: string | null; email: string | null };

export const publicApi = {
  enquire: (input: EnquiryInput) => request<{ id: number; status: string }>("/admission-enquiries", { method: "POST", body: JSON.stringify(input) }),
  branches: () => request<PublicBranch[]>("/branches/public"),
};

/**
 * Server-side reads for public pages, cached and refreshed every 5 minutes (ISR) so pages stay static
 * and fast. When the API is unreachable they resolve to `fallback`, and the page still renders.
 */
async function cachedGet<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${API_URL}${path}`, { next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) });
    return response.ok ? (await response.json()) as T : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Whether new students can still join a batch from its start: one that has already started (by the date in
 * India) is not advertised as open on the website, though it stays active in the LMS for its students.
 */
export function notYetStarted(batch: Pick<ApiBatch, "start_date">, now = new Date()): boolean {
  if (!batch.start_date) return true;
  const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
  return batch.start_date.slice(0, 10) >= today;
}

export const publicData = {
  courses: () => cachedGet<ApiCourse[]>("/courses", []),
  /** Batches open for admission: active and not yet started (see notYetStarted). */
  openBatches: () => cachedGet<Paginated<ApiBatch> | null>("/batches?limit=100", null).then(r => (r?.data ?? []).filter(b => notYetStarted(b))),
  /** Active faculty. The website shows only the ones picked in Admin → Website (see pickedTeachers). */
  faculty: () => cachedGet<ApiFaculty[]>("/faculty", []),
  /** Tests an admin chose to show, once they are over and results are out. */
  leaderboards: () => cachedGet<PublicLeaderboard[]>("/exams/public/leaderboards", []),
  content: (prefix: string) => cachedGet<ApiContent[]>(`/website-content?prefix=${encodeURIComponent(prefix)}`, []),
};

/** Head office: the global ADMIN role (every branch, the catalog, website and settings). */
export const isHeadOffice = (user: Pick<User, "roles" | "is_head_office"> | null | undefined) =>
  !!user && (user.is_head_office ?? user.roles.includes("ADMIN"));

/** Head office or a branch admin: someone who uses the admin portal. */
export const isAnyAdmin = (user: Pick<User, "roles"> | null | undefined) =>
  !!user && (user.roles.includes("ADMIN") || user.roles.includes("BRANCH_ADMIN"));

/** Where a user lands after logging in: admins (head office and branch admins) to the admin portal, faculty to the faculty portal, students to their dashboard. */
export const homeFor = (user: Pick<User, "roles"> | null) =>
  isAnyAdmin(user) ? "/admin" : user?.roles.includes("FACULTY") ? "/teach" : "/student";

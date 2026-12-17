import type { DetectedPestContext } from "@/lib/types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const TOKEN_KEY = "agriguard_token";
const USER_KEY = "agriguard_user";
const PEST_CONTEXT_KEY = "agriguard_latest_pest_context";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredAuth(token: string, user: unknown): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  const role = (user as { role?: string })?.role || "farmer";
  document.cookie = `agriguard_token=${encodeURIComponent(
    token
  )}; path=/; max-age=1800; SameSite=Lax`;
  document.cookie = `agriguard_role=${encodeURIComponent(
    role
  )}; path=/; max-age=1800; SameSite=Lax`;
}

export function clearStoredAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(PEST_CONTEXT_KEY);
  document.cookie = "agriguard_token=; path=/; max-age=0; SameSite=Lax";
  document.cookie = "agriguard_role=; path=/; max-age=0; SameSite=Lax";
}

export function setActivePestContext(ctx: DetectedPestContext): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(PEST_CONTEXT_KEY, JSON.stringify(ctx));
}

export function getActivePestContext(): DetectedPestContext | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PEST_CONTEXT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DetectedPestContext;
  } catch {
    return null;
  }
}

export function clearActivePestContext(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(PEST_CONTEXT_KEY);
}

export function resolveImageUrl(path?: string | null): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  authRequired = true
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (authRequired) {
    const token = getStoredToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    cache: "no-store",
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (typeof data?.detail === "string") {
        detail = data.detail;
      } else if (Array.isArray(data?.detail)) {
        detail = data.detail
          .map((d: { msg?: string }) =>
            (d.msg || "").replace(/^Value error,\s*/i, "")
          )
          .filter(Boolean)
          .join(" • ");
      }
    } catch {
      // keep fallback detail
    }
    throw new ApiError(detail, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

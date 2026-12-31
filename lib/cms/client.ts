import "server-only";

export const REVALIDATE_SECONDS = 60;

export function getStrapiBaseUrl(): string {
  return (
    process.env.STRAPI_URL ||
    process.env.NEXT_PUBLIC_STRAPI_URL ||
    "http://127.0.0.1:1337"
  ).replace(/\/+$/, "");
}

export function getStrapiHeaders(withWriteToken = false): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = withWriteToken
    ? process.env.STRAPI_API_TOKEN
    : process.env.STRAPI_READ_TOKEN || process.env.STRAPI_API_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export interface StrapiResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

/**
 * Menormalkan satu entri Strapi v5 (flat) maupun Strapi v4 (`{ id, attributes }`).
 */
export function unwrapEntry<T extends Record<string, unknown>>(
  raw: unknown
): (T & { id: string }) | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  if (obj.attributes && typeof obj.attributes === "object") {
    const attrs = obj.attributes as Record<string, unknown>;
    const id = String(obj.documentId ?? obj.id ?? "");
    return { ...(attrs as T), id };
  }

  const id = String(obj.documentId ?? obj.id ?? "");
  return { ...(obj as T), id };
}

/**
 * Menormalkan koleksi entri Strapi v5/v4.
 */
export function unwrapList<T extends Record<string, unknown>>(
  raw: unknown
): (T & { id: string })[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => unwrapEntry<T>(item))
    .filter((item): item is T & { id: string } => item !== null);
}

/**
 * Fetch publik ke Strapi REST API dengan ISR Next.js.
 * Mengembalikan `null` jika `STRAPI_URL` belum aktif/terjangkau (misal saat
 * `next build` awal sebelum container/service Strapi dinyalakan).
 */
export async function strapiFetch<T>(
  path: string,
  revalidate: number = REVALIDATE_SECONDS
): Promise<StrapiResponse<T> | null> {
  const url = `${getStrapiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  try {
    const res = await fetch(url, {
      headers: getStrapiHeaders(false),
      next: { revalidate },
    });

    if (!res.ok) {
      console.error(`strapiFetch ${res.status} untuk ${path}`);
      return null;
    }

    return (await res.json()) as StrapiResponse<T>;
  } catch (err) {
    console.warn(
      `strapiFetch gagal menghubungi ${url}:`,
      err instanceof Error ? err.message : String(err)
    );
    return null;
  }
}

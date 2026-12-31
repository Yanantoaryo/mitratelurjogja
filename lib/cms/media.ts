const PUBLIC_STRAPI_BASE =
  process.env.NEXT_PUBLIC_STRAPI_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://mitratelurjogja.com";

/**
 * Mengubah path media Strapi (biasanya `/uploads/...`) menjadi URL absolut
 * agar bisa diproses `next/image` maupun schema JSON-LD.
 */
export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  const base = PUBLIC_STRAPI_BASE.replace(/\/+$/, "");
  const path = url.startsWith("/") ? url : `/${url}`;
  return `${base}${path}`;
}

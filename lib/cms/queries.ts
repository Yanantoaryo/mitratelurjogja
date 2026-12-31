import "server-only";
import { strapiFetch, unwrapEntry, unwrapList } from "./client";
import { resolveMediaUrl } from "./media";
import type {
  Advantage,
  Article,
  ArticleCategory,
  ArticleSummary,
  Availability,
  Faq,
  GalleryImage,
  MediaAsset,
  OpeningHours,
  Product,
  SiteSettings,
  StrapiBlock,
  Testimonial,
} from "./types";

function normalizeMedia(raw: unknown): MediaAsset | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const record = raw as Record<string, unknown>;
  const inner =
    record.data !== undefined
      ? unwrapEntry<Record<string, unknown>>(record.data)
      : unwrapEntry<Record<string, unknown>>(record);

  if (!inner) return undefined;
  const url = resolveMediaUrl(
    typeof inner.url === "string" ? inner.url : undefined
  );
  if (!url) return undefined;

  return {
    url,
    alt:
      typeof inner.alternativeText === "string"
        ? inner.alternativeText
        : undefined,
    width: typeof inner.width === "number" ? inner.width : undefined,
    height: typeof inner.height === "number" ? inner.height : undefined,
  };
}

function normalizeCategory(
  raw: unknown
): { title: string; slug: string } | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const record = raw as Record<string, unknown>;
  const inner =
    record.data !== undefined
      ? unwrapEntry<Record<string, unknown>>(record.data)
      : unwrapEntry<Record<string, unknown>>(record);

  if (!inner || typeof inner.title !== "string" || typeof inner.slug !== "string") {
    return undefined;
  }
  return { title: inner.title, slug: inner.slug };
}

function normalizeTags(raw: unknown): string[] | undefined {
  if (Array.isArray(raw)) {
    const items = raw
      .map((t) => (typeof t === "string" ? t.trim() : ""))
      .filter(Boolean);
    return items.length ? items : undefined;
  }
  if (typeof raw === "string") {
    const items = raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    return items.length ? items : undefined;
  }
  return undefined;
}

export async function getProducts(): Promise<Product[]> {
  const res = await strapiFetch<unknown[]>(
    "/api/products?populate=image&sort[0]=order:asc&sort[1]=createdAt:asc&pagination[pageSize]=100"
  );
  return unwrapList<Record<string, unknown>>(res?.data).map((item) => ({
    id: item.id,
    name: String(item.name ?? ""),
    slug: String(item.slug ?? ""),
    description:
      typeof item.description === "string" ? item.description : undefined,
    image: normalizeMedia(item.image),
    price: typeof item.price === "number" ? item.price : undefined,
    unit: typeof item.unit === "string" ? item.unit : undefined,
    availability:
      typeof item.availability === "string"
        ? (item.availability as Availability)
        : undefined,
  }));
}

export async function getProductSlugs(): Promise<string[]> {
  const res = await strapiFetch<unknown[]>(
    "/api/products?fields[0]=slug&pagination[pageSize]=200"
  );
  return unwrapList<Record<string, unknown>>(res?.data)
    .map((p) => (typeof p.slug === "string" ? p.slug : ""))
    .filter(Boolean);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const params = new URLSearchParams({
    "filters[slug][$eq]": slug,
    populate: "image",
    "pagination[pageSize]": "1",
  });
  const res = await strapiFetch<unknown[]>(`/api/products?${params.toString()}`);
  const item = unwrapList<Record<string, unknown>>(res?.data)[0];
  if (!item) return null;

  return {
    id: item.id,
    name: String(item.name ?? ""),
    slug: String(item.slug ?? ""),
    description:
      typeof item.description === "string" ? item.description : undefined,
    image: normalizeMedia(item.image),
    price: typeof item.price === "number" ? item.price : undefined,
    unit: typeof item.unit === "string" ? item.unit : undefined,
    availability:
      typeof item.availability === "string"
        ? (item.availability as Availability)
        : undefined,
  };
}

export async function getAdvantages(): Promise<Advantage[]> {
  const res = await strapiFetch<unknown[]>(
    "/api/advantages?sort[0]=order:asc&sort[1]=createdAt:asc&pagination[pageSize]=50"
  );
  return unwrapList<Record<string, unknown>>(res?.data).map((item) => ({
    id: item.id,
    title: String(item.title ?? ""),
    description:
      typeof item.description === "string" ? item.description : undefined,
    icon: typeof item.icon === "string" ? item.icon : undefined,
  }));
}

export async function getTestimonials(): Promise<Testimonial[]> {
  const res = await strapiFetch<unknown[]>(
    "/api/testimonials?populate=photo&sort[0]=order:asc&sort[1]=createdAt:asc&pagination[pageSize]=50"
  );
  return unwrapList<Record<string, unknown>>(res?.data).map((item) => ({
    id: item.id,
    name: String(item.name ?? ""),
    role: typeof item.role === "string" ? item.role : undefined,
    quote: String(item.quote ?? ""),
    photo: normalizeMedia(item.photo),
    rating: typeof item.rating === "number" ? item.rating : undefined,
  }));
}

export async function getFaqs(): Promise<Faq[]> {
  const res = await strapiFetch<unknown[]>(
    "/api/faqs?sort[0]=order:asc&sort[1]=createdAt:asc&pagination[pageSize]=100"
  );
  return unwrapList<Record<string, unknown>>(res?.data).map((item) => ({
    id: item.id,
    question: String(item.question ?? ""),
    answer: String(item.answer ?? ""),
  }));
}

export async function getArticleCategories(): Promise<ArticleCategory[]> {
  const res = await strapiFetch<unknown[]>(
    "/api/article-categories?sort[0]=title:asc&pagination[pageSize]=50"
  );
  return unwrapList<Record<string, unknown>>(res?.data).map((item) => ({
    id: item.id,
    title: String(item.title ?? ""),
    slug: String(item.slug ?? ""),
    description:
      typeof item.description === "string" ? item.description : undefined,
  }));
}

function mapArticleSummary(item: Record<string, unknown> & { id: string }): ArticleSummary {
  const coverImage = normalizeMedia(item.coverImage);
  const coverAlt =
    typeof item.coverAlt === "string" && item.coverAlt
      ? item.coverAlt
      : coverImage?.alt;

  return {
    id: item.id,
    title: String(item.title ?? ""),
    slug: String(item.slug ?? ""),
    excerpt: typeof item.excerpt === "string" ? item.excerpt : undefined,
    coverImage,
    coverAlt,
    author: typeof item.author === "string" ? item.author : undefined,
    publishedAt: String(
      item.publishedAt ?? item.createdAt ?? new Date().toISOString()
    ),
    category: normalizeCategory(item.category),
  };
}

export async function getArticles(
  opts: { category?: string | null; q?: string | null } = {}
): Promise<ArticleSummary[]> {
  const params = new URLSearchParams({
    "populate[0]": "coverImage",
    "populate[1]": "category",
    "sort[0]": "publishedAt:desc",
    "pagination[pageSize]": "100",
  });

  if (opts.category) {
    params.set("filters[category][slug][$eq]", opts.category);
  }
  if (opts.q) {
    params.set("filters[$or][0][title][$containsi]", opts.q);
    params.set("filters[$or][1][excerpt][$containsi]", opts.q);
  }

  const res = await strapiFetch<unknown[]>(`/api/articles?${params.toString()}`);
  return unwrapList<Record<string, unknown>>(res?.data).map(mapArticleSummary);
}

export async function getArticleSlugs(): Promise<string[]> {
  const res = await strapiFetch<unknown[]>(
    "/api/articles?fields[0]=slug&pagination[pageSize]=500"
  );
  return unwrapList<Record<string, unknown>>(res?.data)
    .map((a) => (typeof a.slug === "string" ? a.slug : ""))
    .filter(Boolean);
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  const params = new URLSearchParams({
    "filters[slug][$eq]": slug,
    "populate[0]": "coverImage",
    "populate[1]": "category",
    "pagination[pageSize]": "1",
  });
  const res = await strapiFetch<unknown[]>(`/api/articles?${params.toString()}`);
  const item = unwrapList<Record<string, unknown>>(res?.data)[0];
  if (!item) return null;

  const summary = mapArticleSummary(item);
  const body = Array.isArray(item.body)
    ? (item.body as StrapiBlock[])
    : typeof item.body === "string"
      ? item.body
      : undefined;

  return {
    ...summary,
    body,
    tags: normalizeTags(item.tags),
    source:
      item.source === "claude-ai" || item.source === "manual"
        ? item.source
        : undefined,
  };
}

export async function getRelatedArticles(
  slug: string,
  categorySlug: string
): Promise<ArticleSummary[]> {
  const params = new URLSearchParams({
    "filters[slug][$ne]": slug,
    "filters[category][slug][$eq]": categorySlug,
    "populate[0]": "coverImage",
    "populate[1]": "category",
    "sort[0]": "publishedAt:desc",
    "pagination[pageSize]": "3",
  });
  const res = await strapiFetch<unknown[]>(`/api/articles?${params.toString()}`);
  return unwrapList<Record<string, unknown>>(res?.data).map(mapArticleSummary);
}

export async function getSitemapEntries(revalidate = 3600): Promise<{
  articles: { slug: string; updatedAt: string }[];
  products: { slug: string; updatedAt: string }[];
}> {
  const [articlesRes, productsRes] = await Promise.all([
    strapiFetch<unknown[]>(
      "/api/articles?fields[0]=slug&fields[1]=updatedAt&sort[0]=publishedAt:desc&pagination[pageSize]=500",
      revalidate
    ),
    strapiFetch<unknown[]>(
      "/api/products?fields[0]=slug&fields[1]=updatedAt&pagination[pageSize]=200",
      revalidate
    ),
  ]);

  const mapEntries = (raw: unknown[] | undefined) =>
    unwrapList<Record<string, unknown>>(raw)
      .filter((e) => typeof e.slug === "string" && e.slug.length > 0)
      .map((e) => ({
        slug: String(e.slug),
        updatedAt: String(e.updatedAt ?? new Date().toISOString()),
      }));

  return {
    articles: mapEntries(articlesRes?.data),
    products: mapEntries(productsRes?.data),
  };
}

export async function getGalleryImages(): Promise<GalleryImage[]> {
  const res = await strapiFetch<unknown[]>(
    "/api/gallery-images?populate=image&sort[0]=order:asc&sort[1]=createdAt:desc&pagination[pageSize]=100"
  );
  return unwrapList<Record<string, unknown>>(res?.data)
    .map((item): GalleryImage | null => {
      const media = normalizeMedia(item.image);
      if (!media?.url) return null;
      return {
        id: item.id,
        title: String(item.title ?? ""),
        alt:
          typeof item.alt === "string" && item.alt ? item.alt : media.alt,
        category: typeof item.category === "string" ? item.category : undefined,
        takenAt: typeof item.takenAt === "string" ? item.takenAt : undefined,
        url: media.url,
        width: media.width ?? 1200,
        height: media.height ?? 900,
      };
    })
    .filter((img): img is GalleryImage => img !== null);
}

export async function getSiteSettings(): Promise<SiteSettings | null> {
  const res = await strapiFetch<unknown>(
    "/api/site-setting?populate[0]=geo&populate[1]=openingHours&populate[2]=socials&populate[3]=stats"
  );
  const item = unwrapEntry<Record<string, unknown>>(res?.data);
  if (!item) return null;

  const phones = Array.isArray(item.phones)
    ? item.phones.map((p) => String(p)).filter(Boolean)
    : undefined;

  const openingHours = Array.isArray(item.openingHours)
    ? (item.openingHours as OpeningHours[])
    : undefined;

  const geo =
    item.geo && typeof item.geo === "object"
      ? (item.geo as { lat?: number; lng?: number })
      : undefined;

  const socials =
    item.socials && typeof item.socials === "object"
      ? (item.socials as { instagram?: string; facebook?: string; tiktok?: string })
      : undefined;

  const stats = Array.isArray(item.stats)
    ? (item.stats as { value?: string; label?: string }[])
    : undefined;

  return {
    businessName:
      typeof item.businessName === "string" ? item.businessName : undefined,
    tagline: typeof item.tagline === "string" ? item.tagline : undefined,
    description:
      typeof item.description === "string" ? item.description : undefined,
    address: typeof item.address === "string" ? item.address : undefined,
    geo,
    phones,
    openingHours,
    socials,
    stats,
  };
}

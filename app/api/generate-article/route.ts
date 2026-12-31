import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import {
  getStrapiBaseUrl,
  getStrapiHeaders,
  unwrapEntry,
  unwrapList,
} from "@/lib/cms/client";
import type { StrapiBlock } from "@/lib/cms/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

interface TopicBrief {
  id: string;
  title: string;
  topic: string;
  keywords?: string[];
  lastUsedAt?: string | null;
  categoryId?: string;
  categoryTitle?: string;
}

/** Bentuk yang dipaksakan ke model. `additionalProperties: false` wajib. */
const ARTICLE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    slug: {
      type: "string",
      description: "kebab-case, hanya a-z, 0-9, dan tanda hubung",
    },
    excerpt: { type: "string" },
    tags: { type: "array", items: { type: "string" } },
    body: {
      type: "array",
      items: {
        type: "object",
        properties: {
          kind: { type: "string", enum: ["heading", "paragraph", "bullet"] },
          text: { type: "string" },
        },
        required: ["kind", "text"],
        additionalProperties: false,
      },
    },
  },
  required: ["title", "slug", "excerpt", "tags", "body"],
  additionalProperties: false,
} as const;

interface GeneratedArticle {
  title: string;
  slug: string;
  excerpt: string;
  tags: string[];
  body: { kind: "heading" | "paragraph" | "bullet"; text: string }[];
}

const SYSTEM_PROMPT = `Kamu menulis artikel blog untuk Mitra Telur Jogja, supplier telur ayam komersial dan telur omega di Daerah Istimewa Yogyakarta.

Tulis dalam Bahasa Indonesia yang jelas dan lugas, untuk pembaca umum dan pemilik usaha kuliner.

Aturan:
- Jangan mengarang klaim medis, angka statistik, sertifikasi, atau penghargaan.
- Jangan menyebut harga spesifik. Harga berubah harian.
- Jangan menulis testimoni atau nama pelanggan.
- Tulis 5 sampai 9 blok isi. Mulai dengan satu paragraf pembuka sebelum heading pertama.
- Slug harus kebab-case dan diturunkan dari judul.`;

function secretMatches(provided: string, expected: string): boolean {
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

function extractSecret(request: Request): string {
  const bearer = request.headers.get("authorization");
  if (bearer?.startsWith("Bearer ")) return bearer.slice(7);
  return request.headers.get("x-cron-secret") ?? "";
}

/**
 * Mengonversi blok terstruktur hasil Claude ke format Strapi v5 Rich Text (Blocks),
 * sekaligus menggabungkan bullet berurutan ke dalam satu node `list`.
 */
function toStrapiBlocks(blocks: GeneratedArticle["body"]): StrapiBlock[] {
  const result: StrapiBlock[] = [];

  for (const block of blocks) {
    if (block.kind === "heading") {
      result.push({
        type: "heading",
        level: 2,
        children: [{ type: "text", text: block.text }],
      });
      continue;
    }

    if (block.kind === "bullet") {
      const prev = result[result.length - 1];
      const item = {
        type: "list-item" as const,
        children: [{ type: "text" as const, text: block.text }],
      };
      if (prev && prev.type === "list" && prev.format === "unordered") {
        prev.children = [...(prev.children ?? []), item];
      } else {
        result.push({
          type: "list",
          format: "unordered",
          children: [item],
        });
      }
      continue;
    }

    result.push({
      type: "paragraph",
      children: [{ type: "text", text: block.text }],
    });
  }

  return result;
}

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 96);
}

async function fetchNextBrief(
  strapiBase: string,
  headers: HeadersInit
): Promise<TopicBrief | null> {
  const res = await fetch(
    `${strapiBase}/api/topic-briefs?filters[active][$eq]=true&populate=category&pagination[pageSize]=100`,
    { headers, cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error(`Gagal membaca topic-briefs (${res.status})`);
  }
  const json = (await res.json()) as { data?: unknown[] };
  const items = unwrapList<Record<string, unknown>>(json.data);
  if (items.length === 0) return null;

  const briefs: TopicBrief[] = items.map((item) => {
    const cat = unwrapEntry<Record<string, unknown>>(
      (item.category as Record<string, unknown> | undefined)?.data ??
        item.category
    );
    return {
      id: item.id,
      title: String(item.title ?? ""),
      topic: String(item.topic ?? ""),
      keywords: Array.isArray(item.keywords)
        ? item.keywords.map((k) => String(k))
        : undefined,
      lastUsedAt:
        typeof item.lastUsedAt === "string" ? item.lastUsedAt : null,
      categoryId: cat?.id || undefined,
      categoryTitle: typeof cat?.title === "string" ? cat.title : undefined,
    };
  });

  // Sort di JS agar `null` (belum pernah dipakai) selalu didahulukan di PostgreSQL maupun MySQL.
  briefs.sort((a, b) =>
    (a.lastUsedAt ?? "1970-01-01").localeCompare(b.lastUsedAt ?? "1970-01-01")
  );
  return briefs[0] ?? null;
}

async function handler(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const strapiToken = process.env.STRAPI_API_TOKEN;

  if (!cronSecret) {
    console.error("generate-article: CRON_SECRET belum diset");
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  if (!secretMatches(extractSecret(request), cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!apiKey) {
    console.error("generate-article: ANTHROPIC_API_KEY belum diset");
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  if (!strapiToken) {
    console.error("generate-article: STRAPI_API_TOKEN belum diset");
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  const strapiBase = getStrapiBaseUrl();
  const strapiHeaders = getStrapiHeaders(true);

  let brief: TopicBrief | null;
  try {
    brief = await fetchNextBrief(strapiBase, strapiHeaders);
  } catch (err) {
    console.error("generate-article: gagal fetch topicBrief", err);
    return NextResponse.json({ error: "Strapi read failed" }, { status: 502 });
  }

  if (!brief) {
    return NextResponse.json(
      { error: "Tidak ada topicBrief aktif" },
      { status: 404 }
    );
  }

  const anthropic = new Anthropic({ apiKey });

  let generated: GeneratedArticle;
  try {
    const message = await anthropic.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 16000,
      thinking: { type: "adaptive" },
      output_config: {
        effort: "medium",
        format: { type: "json_schema", schema: ARTICLE_SCHEMA },
      },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            `Tulis satu artikel blog.`,
            `Topik: ${brief.topic}`,
            brief.keywords?.length
              ? `Kata kunci SEO yang relevan: ${brief.keywords.join(", ")}`
              : null,
            brief.categoryTitle ? `Kategori: ${brief.categoryTitle}` : null,
          ]
            .filter(Boolean)
            .join("\n"),
        },
      ],
    });

    if (message.stop_reason === "refusal") {
      console.error("generate-article: model menolak", message.stop_details);
      return NextResponse.json({ error: "Permintaan ditolak" }, { status: 422 });
    }
    if (message.stop_reason === "max_tokens") {
      console.error("generate-article: output terpotong max_tokens");
      return NextResponse.json({ error: "Output terpotong" }, { status: 502 });
    }

    const text = message.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") {
      return NextResponse.json(
        { error: "Model tidak mengembalikan teks" },
        { status: 502 }
      );
    }
    generated = JSON.parse(text.text) as GeneratedArticle;
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("generate-article: ANTHROPIC_API_KEY ditolak");
      return NextResponse.json({ error: "Anthropic auth gagal" }, { status: 502 });
    }
    if (error instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "Rate limited" }, { status: 429 });
    }
    if (error instanceof Anthropic.APIError) {
      console.error("generate-article: Anthropic API error", error.status);
      return NextResponse.json({ error: "Anthropic API error" }, { status: 502 });
    }
    console.error("generate-article: gagal parse output", error);
    return NextResponse.json({ error: "Output tidak valid" }, { status: 502 });
  }

  const slug = slugify(generated.slug || generated.title);
  if (!slug) {
    return NextResponse.json({ error: "Slug kosong" }, { status: 502 });
  }

  // Ditulis sebagai draft (`?status=draft` pada Strapi v5) agar owner meninjau
  // dan klik Publish di /admin terlebih dahulu.
  const createRes = await fetch(`${strapiBase}/api/articles?status=draft`, {
    method: "POST",
    headers: strapiHeaders,
    body: JSON.stringify({
      data: {
        title: generated.title,
        slug,
        excerpt: generated.excerpt,
        body: toStrapiBlocks(generated.body),
        tags: generated.tags,
        author: "Mitra Telur Jogja",
        source: "claude-ai",
        ...(brief.categoryId && { category: brief.categoryId }),
      },
    }),
  });

  if (!createRes.ok) {
    const errBody = await createRes.text();
    console.error("generate-article: gagal simpan draft ke Strapi", errBody);
    return NextResponse.json(
      { error: "Gagal menyimpan draft ke Strapi" },
      { status: 502 }
    );
  }

  const created = (await createRes.json()) as { data?: { documentId?: string; id?: number } };

  await fetch(`${strapiBase}/api/topic-briefs/${brief.id}`, {
    method: "PUT",
    headers: strapiHeaders,
    body: JSON.stringify({
      data: { lastUsedAt: new Date().toISOString() },
    }),
  });

  return NextResponse.json({
    ok: true,
    draftId: created.data?.documentId ?? created.data?.id ?? null,
    slug,
    title: generated.title,
    briefUsed: brief.title,
  });
}

export const GET = handler;
export const POST = handler;

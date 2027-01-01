/**
 * Migrasi seluruh data & media dari Sanity.io (project lama) ke Strapi v5.
 *
 * Aman dijalankan berulang kali (idempoten): mengecek entri yang sudah ada
 * berdasarkan slug / judul / pertanyaan / nama, dan mengecek file media
 * berdasarkan nama file sebelum mengunggah ulang.
 *
 * Pemakaian:
 *   node --env-file=.env.local scripts/migrate-sanity-to-strapi.mjs --dry-run
 *   STRAPI_URL=https://mitratelurjogja.com STRAPI_API_TOKEN=... node scripts/migrate-sanity-to-strapi.mjs
 */

const DRY_RUN = process.argv.includes("--dry-run");

const SANITY_PROJECT_ID =
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "a70neb92";
const SANITY_DATASET = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
const SANITY_API_VERSION =
  process.env.NEXT_PUBLIC_SANITY_API_VERSION || "2024-10-01";

const STRAPI_URL = (
  process.env.STRAPI_URL ||
  process.env.NEXT_PUBLIC_STRAPI_URL ||
  "https://mitratelurjogja.com"
).replace(/\/+$/, "");

const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN;

const GROQ_QUERY = `{
  "products": *[_type=="product"] | order(order asc, _createdAt asc) {
    name,
    "slug": slug.current,
    description,
    price,
    unit,
    availability,
    order,
    "imageUrl": image.asset->url,
    "imageFilename": image.asset->originalFilename,
    "imageMime": image.asset->mimeType,
    "imageAlt": image.alt
  },
  "advantages": *[_type=="advantage"] | order(order asc, _createdAt asc) {
    title, description, icon, order
  },
  "testimonials": *[_type=="testimonial"] | order(order asc, _createdAt asc) {
    name, role, quote, rating, order,
    "photoUrl": photo.asset->url,
    "photoFilename": photo.asset->originalFilename,
    "photoMime": photo.asset->mimeType
  },
  "faqs": *[_type=="faq"] | order(order asc, _createdAt asc) {
    question, answer, order
  },
  "categories": *[_type=="articleCategory"] | order(title asc) {
    title,
    "slug": slug.current,
    description
  },
  "articles": *[_type=="article"] | order(publishedAt asc, _createdAt asc) {
    title,
    "slug": slug.current,
    excerpt,
    coverAlt,
    body,
    tags,
    author,
    source,
    publishedAt,
    _createdAt,
    "categorySlug": category->slug.current,
    "coverUrl": coverImage.asset->url,
    "coverFilename": coverImage.asset->originalFilename,
    "coverMime": coverImage.asset->mimeType
  },
  "gallery": *[_type=="galleryImage"] | order(order asc, _createdAt desc) {
    title,
    category,
    takenAt,
    order,
    "alt": coalesce(alt, image.alt),
    "imageUrl": image.asset->url,
    "imageFilename": image.asset->originalFilename,
    "imageMime": image.asset->mimeType
  },
  "briefs": *[_type=="topicBrief"] {
    title,
    topic,
    keywords,
    active,
    lastUsedAt,
    "categorySlug": category->slug.current
  },
  "settings": *[_type=="siteSettings"][0] {
    businessName,
    tagline,
    description,
    address,
    geo,
    phones,
    openingHours[]{ days, opens, closes },
    socials,
    stats[]{ value, label }
  }
}`;

async function fetchSanityExport() {
  const url = `https://${SANITY_PROJECT_ID}.api.sanity.io/v${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${encodeURIComponent(
    GROQ_QUERY
  )}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Sanity query gagal (${res.status}): ${await res.text()}`);
  }
  const json = await res.json();
  return json.result;
}

async function strapiJson(path, options = {}) {
  const res = await fetch(`${STRAPI_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${STRAPI_TOKEN}`,
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let parsed = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    parsed = { raw: text };
  }
  if (!res.ok) {
    throw new Error(
      `Strapi ${res.status} ${options.method || "GET"} ${path}: ${JSON.stringify(parsed)}`
    );
  }
  return parsed;
}

function entryDocId(entry) {
  return entry?.documentId || entry?.id;
}

async function findOrUploadMedia({ url, filename, mime, alt }) {
  if (!url) return undefined;

  const cleanName = (
    filename ||
    url.split("/").pop()?.split("?")[0] ||
    "image.jpg"
  ).replace(/[^\w.\-() ]+/g, "_");

  const existing = await strapiJson(
    `/api/upload/files?filters[name][$eq]=${encodeURIComponent(cleanName)}`
  );
  if (Array.isArray(existing) && existing.length > 0) {
    console.log(`  ↺ Media sudah ada di Strapi: ${cleanName} (id=${existing[0].id})`);
    return existing[0].id;
  }

  const imgRes = await fetch(url);
  if (!imgRes.ok) {
    throw new Error(`Gagal download gambar dari Sanity: ${url} (${imgRes.status})`);
  }
  const buf = await imgRes.arrayBuffer();
  const contentType =
    mime || imgRes.headers.get("content-type") || "image/jpeg";

  const form = new FormData();
  form.append("files", new Blob([buf], { type: contentType }), cleanName);
  if (alt) {
    form.append("fileInfo", JSON.stringify({ alternativeText: alt }));
  }

  const uploadRes = await fetch(`${STRAPI_URL}/api/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${STRAPI_TOKEN}`,
    },
    body: form,
  });

  const uploaded = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok || !Array.isArray(uploaded) || !uploaded[0]?.id) {
    throw new Error(
      `Strapi upload gagal untuk ${cleanName} (${uploadRes.status}): ${JSON.stringify(uploaded)}`
    );
  }

  console.log(`  ✓ Upload media: ${cleanName} (id=${uploaded[0].id})`);
  return uploaded[0].id;
}

/**
 * Konversi Portable Text Sanity ke format Strapi v5 Rich Text (Blocks).
 */
function portableTextToStrapiBlocks(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) return [];

  const result = [];

  for (const block of blocks) {
    if (!block || block._type !== "block") continue;

    const markDefs = Array.isArray(block.markDefs) ? block.markDefs : [];
    const inlineChildren = (Array.isArray(block.children) ? block.children : []).map(
      (span) => {
        const marks = Array.isArray(span.marks) ? span.marks : [];
        const linkKey = marks.find((m) =>
          markDefs.some((def) => def._key === m && def._type === "link")
        );
        const textNode = {
          type: "text",
          text: String(span.text ?? ""),
          ...(marks.includes("strong") && { bold: true }),
          ...(marks.includes("em") && { italic: true }),
          ...(marks.includes("underline") && { underline: true }),
          ...(marks.includes("strike-through") && { strikethrough: true }),
          ...(marks.includes("code") && { code: true }),
        };

        if (linkKey) {
          const def = markDefs.find((d) => d._key === linkKey);
          if (def?.href) {
            return {
              type: "link",
              url: String(def.href),
              children: [textNode],
            };
          }
        }
        return textNode;
      }
    );

    if (block.listItem) {
      const format = block.listItem === "number" ? "ordered" : "unordered";
      const listItem = {
        type: "list-item",
        children: inlineChildren.length
          ? inlineChildren
          : [{ type: "text", text: "" }],
      };
      const prev = result[result.length - 1];
      if (prev && prev.type === "list" && prev.format === format) {
        prev.children.push(listItem);
      } else {
        result.push({
          type: "list",
          format,
          children: [listItem],
        });
      }
      continue;
    }

    const style = block.style || "normal";
    if (/^h[1-6]$/.test(style)) {
      result.push({
        type: "heading",
        level: Number(style.slice(1)),
        children: inlineChildren.length
          ? inlineChildren
          : [{ type: "text", text: "" }],
      });
      continue;
    }

    if (style === "blockquote") {
      result.push({
        type: "quote",
        children: inlineChildren.length
          ? inlineChildren
          : [{ type: "text", text: "" }],
      });
      continue;
    }

    result.push({
      type: "paragraph",
      children: inlineChildren.length
        ? inlineChildren
        : [{ type: "text", text: "" }],
    });
  }

  return result;
}

async function migrateCategories(categories) {
  const res = await strapiJson("/api/article-categories?pagination[pageSize]=100");
  const existingMap = new Map();
  for (const c of res.data || []) {
    if (c.slug) existingMap.set(c.slug, entryDocId(c));
  }

  for (const cat of categories || []) {
    if (!cat.slug) continue;
    if (existingMap.has(cat.slug)) {
      console.log(`↺ Kategori sudah ada: ${cat.slug}`);
      continue;
    }
    const created = await strapiJson("/api/article-categories", {
      method: "POST",
      body: JSON.stringify({
        data: {
          title: cat.title,
          slug: cat.slug,
          description: cat.description || undefined,
        },
      }),
    });
    existingMap.set(cat.slug, entryDocId(created.data));
    console.log(`✓ Kategori dibuat: ${cat.title}`);
  }
  return existingMap;
}

async function migrateProducts(products) {
  const res = await strapiJson(
    "/api/products?status=published&pagination[pageSize]=100"
  );
  const existing = new Set((res.data || []).map((p) => p.slug));

  for (const p of products || []) {
    if (!p.slug) continue;
    if (existing.has(p.slug)) {
      console.log(`↺ Produk sudah ada: ${p.name}`);
      continue;
    }
    const imageId = await findOrUploadMedia({
      url: p.imageUrl,
      filename: p.imageFilename,
      mime: p.imageMime,
      alt: p.imageAlt || p.name,
    });
    await strapiJson("/api/products?status=published", {
      method: "POST",
      body: JSON.stringify({
        data: {
          name: p.name,
          slug: p.slug,
          description: p.description || undefined,
          ...(typeof p.price === "number" && { price: p.price }),
          ...(p.unit && { unit: p.unit }),
          availability: p.availability || "InStock",
          ...(typeof p.order === "number" && { order: p.order }),
          ...(imageId && { image: imageId }),
        },
      }),
    });
    console.log(`✓ Produk dipublish: ${p.name}`);
  }
}

async function migrateGallery(gallery) {
  const res = await strapiJson("/api/gallery-images?pagination[pageSize]=100");
  const existing = new Set((res.data || []).map((g) => g.title));

  for (const g of gallery || []) {
    if (!g.title) continue;
    if (existing.has(g.title)) {
      console.log(`↺ Galeri sudah ada: ${g.title}`);
      continue;
    }
    const imageId = await findOrUploadMedia({
      url: g.imageUrl,
      filename: g.imageFilename,
      mime: g.imageMime,
      alt: g.alt || g.title,
    });
    if (!imageId) {
      console.warn(`! Lewati galeri tanpa gambar: ${g.title}`);
      continue;
    }
    await strapiJson("/api/gallery-images", {
      method: "POST",
      body: JSON.stringify({
        data: {
          title: g.title,
          image: imageId,
          ...(g.alt && { alt: g.alt }),
          ...(g.category && { category: g.category }),
          ...(g.takenAt && { takenAt: g.takenAt }),
          ...(typeof g.order === "number" && { order: g.order }),
        },
      }),
    });
    console.log(`✓ Galeri dibuat: ${g.title}`);
  }
}

async function migrateArticles(articles, catMap) {
  const res = await strapiJson(
    "/api/articles?status=published&pagination[pageSize]=200"
  );
  const existing = new Set((res.data || []).map((a) => a.slug));

  for (const a of articles || []) {
    if (!a.slug) continue;
    if (existing.has(a.slug)) {
      console.log(`↺ Artikel sudah ada: ${a.title}`);
      continue;
    }
    const coverId = await findOrUploadMedia({
      url: a.coverUrl,
      filename: a.coverFilename,
      mime: a.coverMime,
      alt: a.coverAlt || a.title,
    });
    const catId = a.categorySlug ? catMap.get(a.categorySlug) : undefined;
    const blocks = portableTextToStrapiBlocks(a.body);

    await strapiJson("/api/articles?status=published", {
      method: "POST",
      body: JSON.stringify({
        data: {
          title: a.title,
          slug: a.slug,
          ...(a.excerpt && { excerpt: a.excerpt }),
          ...(coverId && { coverImage: coverId }),
          ...(a.coverAlt && { coverAlt: a.coverAlt }),
          body: blocks,
          ...(catId && { category: catId }),
          ...(Array.isArray(a.tags) && a.tags.length > 0 && { tags: a.tags }),
          author: a.author || "Mitra Telur Jogja",
          source: a.source === "claude-ai" ? "claude-ai" : "manual",
        },
      }),
    });
    console.log(`✓ Artikel dipublish: ${a.title}`);
  }
}

async function migrateSimpleCollection({
  endpoint,
  label,
  items,
  keyField,
  mapData,
}) {
  const res = await strapiJson(`${endpoint}?pagination[pageSize]=100`);
  const existing = new Set((res.data || []).map((item) => item[keyField]));

  for (const item of items || []) {
    const key = item[keyField];
    if (!key) continue;
    if (existing.has(key)) {
      console.log(`↺ ${label} sudah ada: ${key}`);
      continue;
    }
    await strapiJson(endpoint, {
      method: "POST",
      body: JSON.stringify({ data: mapData(item) }),
    });
    console.log(`✓ ${label} dibuat: ${key}`);
  }
}

async function migrateSiteSettings(settings) {
  if (!settings) return;
  await strapiJson("/api/site-setting", {
    method: "PUT",
    body: JSON.stringify({
      data: {
        businessName: settings.businessName,
        tagline: settings.tagline,
        description: settings.description,
        address: settings.address,
        geo: settings.geo,
        phones: settings.phones,
        openingHours: settings.openingHours,
        socials: settings.socials,
        stats: settings.stats,
      },
    }),
  });
  console.log("✓ Site Setting diperbarui");
}

async function main() {
  console.log(`Mengambil data dari Sanity (${SANITY_PROJECT_ID}/${SANITY_DATASET})...`);
  const data = await fetchSanityExport();

  console.log("Ringkasan data Sanity:");
  console.log(`  - Categories   : ${data.categories?.length ?? 0}`);
  console.log(`  - Products     : ${data.products?.length ?? 0}`);
  console.log(`  - Articles     : ${data.articles?.length ?? 0}`);
  console.log(`  - Gallery      : ${data.gallery?.length ?? 0}`);
  console.log(`  - Advantages   : ${data.advantages?.length ?? 0}`);
  console.log(`  - Testimonials : ${data.testimonials?.length ?? 0}`);
  console.log(`  - FAQs         : ${data.faqs?.length ?? 0}`);
  console.log(`  - Topic Briefs : ${data.briefs?.length ?? 0}`);
  console.log(`  - Site Setting : ${data.settings ? 1 : 0}`);

  if (DRY_RUN) {
    console.log(`\n[dry-run] Target Strapi: ${STRAPI_URL}`);
    for (const a of data.articles || []) {
      const blocks = portableTextToStrapiBlocks(a.body);
      console.log(
        `  - Artikel "${a.slug}": ${blocks.length} Strapi blocks, cover: ${a.coverFilename || "none"}`
      );
    }
    return;
  }

  if (!STRAPI_TOKEN) {
    console.error(
      "Error: STRAPI_API_TOKEN belum diisi. Jalankan dengan STRAPI_API_TOKEN=<token>."
    );
    process.exit(1);
  }

  console.log(`\nMemulai migrasi ke Strapi: ${STRAPI_URL}`);
  const catMap = await migrateCategories(data.categories);
  await migrateProducts(data.products);
  await migrateGallery(data.gallery);
  await migrateArticles(data.articles, catMap);

  await migrateSimpleCollection({
    endpoint: "/api/advantages",
    label: "Advantage",
    items: data.advantages,
    keyField: "title",
    mapData: (a) => ({
      title: a.title,
      description: a.description,
      icon: a.icon,
      order: a.order,
    }),
  });

  await migrateSimpleCollection({
    endpoint: "/api/testimonials",
    label: "Testimonial",
    items: data.testimonials,
    keyField: "name",
    mapData: (t) => ({
      name: t.name,
      role: t.role,
      quote: t.quote,
      rating: t.rating,
      order: t.order,
    }),
  });

  await migrateSimpleCollection({
    endpoint: "/api/faqs",
    label: "FAQ",
    items: data.faqs,
    keyField: "question",
    mapData: (f) => ({
      question: f.question,
      answer: f.answer,
      order: f.order,
    }),
  });

  await migrateSimpleCollection({
    endpoint: "/api/topic-briefs",
    label: "Topic Brief",
    items: data.briefs,
    keyField: "title",
    mapData: (b) => ({
      title: b.title,
      topic: b.topic,
      keywords: b.keywords,
      active: b.active ?? true,
      ...(b.lastUsedAt && { lastUsedAt: b.lastUsedAt }),
      ...(b.categorySlug &&
        catMap.get(b.categorySlug) && { category: catMap.get(b.categorySlug) }),
    }),
  });

  await migrateSiteSettings(data.settings);
  console.log("\nMigrasi Sanity -> Strapi selesai!");
}

main().catch((err) => {
  console.error("Migrasi gagal:", err.message);
  process.exit(1);
});

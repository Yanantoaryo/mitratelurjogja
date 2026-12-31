/**
 * Otomatis membuat 9 Content-Type Strapi v5 (schema.json, controller, router,
 * service) ke dalam direktori proyek Strapi agar tidak perlu klik satu-satu
 * di Content-Type Builder.
 *
 * Cara pakai di VPS:
 *   node /var/www/mitratelurjogja/deploy/bootstrap-strapi-schemas.mjs /var/www/strapi-cms
 */

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const targetDir = process.argv[2];
if (!targetDir) {
  console.error("Pemakaian: node bootstrap-strapi-schemas.mjs <path-ke-folder-strapi>");
  process.exit(1);
}

const strapiRoot = resolve(targetDir);
if (!existsSync(join(strapiRoot, "package.json"))) {
  console.error(`Bukan folder proyek Strapi yang valid: ${strapiRoot}`);
  process.exit(1);
}

const isTs = existsSync(join(strapiRoot, "tsconfig.json"));
const ext = isTs ? "ts" : "js";

const SCHEMAS = [
  {
    singular: "product",
    plural: "products",
    kind: "collectionType",
    displayName: "Product",
    draftAndPublish: true,
    attributes: {
      name: { type: "string", required: true },
      slug: { type: "uid", targetField: "name", required: true },
      description: { type: "text" },
      image: { type: "media", multiple: false, required: false, allowedTypes: ["images"] },
      price: { type: "integer" },
      unit: { type: "string" },
      availability: {
        type: "enumeration",
        enum: ["InStock", "OutOfStock", "PreOrder"],
        default: "InStock",
      },
      order: { type: "integer" },
    },
  },
  {
    singular: "advantage",
    plural: "advantages",
    kind: "collectionType",
    displayName: "Advantage",
    draftAndPublish: false,
    attributes: {
      title: { type: "string", required: true },
      description: { type: "text" },
      icon: { type: "string" },
      order: { type: "integer" },
    },
  },
  {
    singular: "testimonial",
    plural: "testimonials",
    kind: "collectionType",
    displayName: "Testimonial",
    draftAndPublish: false,
    attributes: {
      name: { type: "string", required: true },
      role: { type: "string" },
      quote: { type: "text", required: true },
      photo: { type: "media", multiple: false, required: false, allowedTypes: ["images"] },
      rating: { type: "integer", min: 1, max: 5 },
      order: { type: "integer" },
    },
  },
  {
    singular: "faq",
    plural: "faqs",
    kind: "collectionType",
    displayName: "FAQ",
    draftAndPublish: false,
    attributes: {
      question: { type: "string", required: true },
      answer: { type: "text", required: true },
      order: { type: "integer" },
    },
  },
  {
    singular: "article-category",
    plural: "article-categories",
    kind: "collectionType",
    displayName: "Article Category",
    draftAndPublish: false,
    attributes: {
      title: { type: "string", required: true },
      slug: { type: "uid", targetField: "title", required: true },
      description: { type: "text" },
    },
  },
  {
    singular: "article",
    plural: "articles",
    kind: "collectionType",
    displayName: "Article",
    draftAndPublish: true,
    attributes: {
      title: { type: "string", required: true },
      slug: { type: "uid", targetField: "title", required: true },
      excerpt: { type: "text" },
      coverImage: { type: "media", multiple: false, required: false, allowedTypes: ["images"] },
      coverAlt: { type: "string" },
      body: { type: "blocks" },
      category: {
        type: "relation",
        relation: "manyToOne",
        target: "api::article-category.article-category",
      },
      tags: { type: "json" },
      author: { type: "string", default: "Mitra Telur Jogja" },
      source: {
        type: "enumeration",
        enum: ["manual", "claude-ai"],
        default: "manual",
      },
    },
  },
  {
    singular: "topic-brief",
    plural: "topic-briefs",
    kind: "collectionType",
    displayName: "Topic Brief",
    draftAndPublish: false,
    attributes: {
      title: { type: "string", required: true },
      topic: { type: "text", required: true },
      keywords: { type: "json" },
      category: {
        type: "relation",
        relation: "manyToOne",
        target: "api::article-category.article-category",
      },
      active: { type: "boolean", default: true },
      lastUsedAt: { type: "datetime" },
    },
  },
  {
    singular: "gallery-image",
    plural: "gallery-images",
    kind: "collectionType",
    displayName: "Gallery Image",
    draftAndPublish: false,
    attributes: {
      title: { type: "string", required: true },
      image: { type: "media", multiple: false, required: true, allowedTypes: ["images"] },
      alt: { type: "string" },
      category: {
        type: "enumeration",
        enum: ["kegiatan", "produk", "event", "kunjungan-farm"],
      },
      takenAt: { type: "date" },
      order: { type: "integer" },
    },
  },
  {
    singular: "site-setting",
    plural: "site-settings",
    kind: "singleType",
    displayName: "Site Setting",
    draftAndPublish: false,
    attributes: {
      businessName: { type: "string" },
      tagline: { type: "string" },
      description: { type: "text" },
      address: { type: "string" },
      geo: { type: "json" },
      phones: { type: "json" },
      openingHours: { type: "json" },
      socials: { type: "json" },
      stats: { type: "json" },
    },
  },
];

function coreFactoryFile(factoryFn, uid) {
  if (isTs) {
    return `import { factories } from '@strapi/strapi';\n\nexport default factories.${factoryFn}('${uid}');\n`;
  }
  return `'use strict';\n\nconst { ${factoryFn} } = require('@strapi/strapi').factories;\n\nmodule.exports = ${factoryFn}('${uid}');\n`;
}

for (const def of SCHEMAS) {
  const apiDir = join(strapiRoot, "src", "api", def.singular);
  const ctDir = join(apiDir, "content-types", def.singular);
  const ctrlDir = join(apiDir, "controllers");
  const routeDir = join(apiDir, "routes");
  const svcDir = join(apiDir, "services");

  for (const dir of [ctDir, ctrlDir, routeDir, svcDir]) {
    mkdirSync(dir, { recursive: true });
  }

  const schemaJson = {
    kind: def.kind,
    collectionName: def.plural.replace(/-/g, "_"),
    info: {
      singularName: def.singular,
      pluralName: def.plural,
      displayName: def.displayName,
    },
    options: {
      draftAndPublish: def.draftAndPublish,
    },
    pluginOptions: {},
    attributes: def.attributes,
  };

  const uid = `api::${def.singular}.${def.singular}`;
  writeFileSync(join(ctDir, "schema.json"), JSON.stringify(schemaJson, null, 2) + "\n");
  writeFileSync(join(ctrlDir, `${def.singular}.${ext}`), coreFactoryFile("createCoreController", uid));
  writeFileSync(join(routeDir, `${def.singular}.${ext}`), coreFactoryFile("createCoreRouter", uid));
  writeFileSync(join(svcDir, `${def.singular}.${ext}`), coreFactoryFile("createCoreService", uid));
  console.log(`✓ Created Strapi schema: ${def.singular} (${def.kind})`);
}

console.log("\nSelesai! Jalankan `npm run build` di folder Strapi lalu restart PM2.");

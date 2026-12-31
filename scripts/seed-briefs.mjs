/**
 * Seed kategori artikel dan `topic-brief` ke Strapi v5.
 *
 * Aman dijalankan berulang kali: mengecek slug/judul yang sudah ada sebelum
 * membuat entri baru agar `lastUsedAt` brief yang sudah ada tidak ter-reset.
 *
 * Jalankan:
 *   npm run seed:briefs
 *   npm run seed:briefs -- --dry-run
 */

const DRY_RUN = process.argv.includes("--dry-run");
const STRAPI_URL = (
  process.env.STRAPI_URL ||
  process.env.NEXT_PUBLIC_STRAPI_URL ||
  "http://127.0.0.1:1337"
).replace(/\/+$/, "");
const TOKEN = process.env.STRAPI_API_TOKEN;

const CATEGORIES = [
  {
    slug: "bisnis-kuliner",
    title: "Bisnis Kuliner",
    description: "Tips pengadaan, stok, dan manajemen bahan baku untuk usaha kuliner.",
  },
  {
    slug: "nutrisi",
    title: "Nutrisi & Jenis Telur",
    description: "Mengenal jenis-jenis telur ayam dan karakter penggunaannya.",
  },
  {
    slug: "tips-penyimpanan",
    title: "Tips Penyimpanan",
    description: "Cara menyimpan dan menangani telur agar tetap segar.",
  },
];

const BRIEFS = [
  {
    title: "Beda telur negeri, kampung, dan omega",
    topic:
      "Perbandingan telur ayam negeri, telur ayam kampung, dan telur omega dari sisi ciri fisik, tekstur, rasa, dan kecocokan penggunaan di dapur. Fokus pada perbedaan yang bisa diamati langsung, bukan klaim kesehatan.",
    keywords: ["telur negeri", "telur kampung", "telur omega", "jenis telur ayam"],
    categorySlug: "nutrisi",
  },
  {
    title: "Ukuran dan grading telur",
    topic:
      "Penjelasan ukuran telur (kecil, sedang, besar) dan bagaimana pelaku usaha kuliner memilih ukuran yang sesuai untuk kebutuhan bakery, warung makan, atau katering. Termasuk kenapa konsistensi ukuran penting untuk resep.",
    keywords: ["ukuran telur", "grading telur", "telur besar", "telur untuk bakery"],
    categorySlug: "bisnis-kuliner",
  },
  {
    title: "Manajemen stok telur untuk usaha",
    topic:
      "Cara mengelola stok telur di usaha kuliner: sistem rotasi FIFO, menentukan frekuensi pemesanan, mencatat tanggal masuk, dan menekan angka telur rusak atau kedaluwarsa.",
    keywords: ["manajemen stok telur", "rotasi stok", "FIFO telur", "stok dapur"],
    categorySlug: "bisnis-kuliner",
  },
  {
    title: "Cara memilih supplier telur",
    topic:
      "Hal yang perlu diperhatikan saat memilih supplier telur untuk usaha: konsistensi kualitas, keandalan jadwal antar, cara pengemasan, fleksibilitas volume, dan kemudahan komunikasi. Tanpa menyebut harga spesifik.",
    keywords: ["supplier telur", "supplier telur jogja", "distributor telur", "vendor telur"],
    categorySlug: "bisnis-kuliner",
  },
  {
    title: "Menghitung kebutuhan telur untuk acara",
    topic:
      "Panduan praktis memperkirakan jumlah telur untuk katering, hajatan, atau produksi harian: cara menghitung dari porsi dan resep, menyiapkan cadangan, serta mengatur jadwal pengiriman agar telur tetap segar saat dipakai.",
    keywords: ["kebutuhan telur katering", "hitung telur", "telur untuk hajatan", "porsi telur"],
    categorySlug: "bisnis-kuliner",
  },
  {
    title: "Penanganan telur agar tidak pecah",
    topic:
      "Teknik menangani dan mengemas telur agar aman selama pengangkutan dan penyimpanan: posisi ujung telur, penggunaan tray, penumpukan yang aman, dan penanganan saat bongkar muat.",
    keywords: ["telur pecah", "pengemasan telur", "tray telur", "distribusi telur"],
    categorySlug: "tips-penyimpanan",
  },
  {
    title: "Warna cangkang dan kuning telur",
    topic:
      "Menjelaskan apa yang sebenarnya menentukan warna cangkang telur dan warna kuning telur, serta meluruskan anggapan umum bahwa warna menandakan kualitas. Tetap pada penjelasan faktual, tanpa klaim gizi berlebihan.",
    keywords: ["warna cangkang telur", "warna kuning telur", "telur coklat", "kualitas telur"],
    categorySlug: "tips-penyimpanan",
  },
];

async function strapiRequest(path, options = {}) {
  const res = await fetch(`${STRAPI_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${TOKEN}`,
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Strapi ${res.status} ${path}: ${JSON.stringify(body)}`);
  }
  return body;
}

async function main() {
  if (!TOKEN && !DRY_RUN) {
    console.error("Env STRAPI_API_TOKEN belum diisi di .env.local.");
    process.exit(1);
  }

  if (DRY_RUN) {
    console.log(`[dry-run] Target Strapi: ${STRAPI_URL}`);
    console.log(`Kategori (${CATEGORIES.length}):`, CATEGORIES.map((c) => c.slug).join(", "));
    console.log(`Brief (${BRIEFS.length}):`);
    for (const b of BRIEFS) console.log(`  - ${b.title} (${b.categorySlug})`);
    return;
  }

  const existingCats = await strapiRequest("/api/article-categories?pagination[pageSize]=100");
  const catMap = new Map();
  for (const c of existingCats.data || []) {
    const slug = c.slug || c.attributes?.slug;
    const id = c.documentId || c.id;
    if (slug && id) catMap.set(slug, id);
  }

  for (const cat of CATEGORIES) {
    if (catMap.has(cat.slug)) continue;
    const created = await strapiRequest("/api/article-categories", {
      method: "POST",
      body: JSON.stringify({ data: cat }),
    });
    const id = created.data?.documentId || created.data?.id;
    catMap.set(cat.slug, id);
    console.log(`Kategori dibuat: ${cat.title}`);
  }

  const existingBriefs = await strapiRequest("/api/topic-briefs?pagination[pageSize]=100");
  const existingTitles = new Set(
    (existingBriefs.data || []).map((b) => b.title || b.attributes?.title)
  );

  let createdCount = 0;
  for (const brief of BRIEFS) {
    if (existingTitles.has(brief.title)) continue;
    await strapiRequest("/api/topic-briefs", {
      method: "POST",
      body: JSON.stringify({
        data: {
          title: brief.title,
          topic: brief.topic,
          keywords: brief.keywords,
          active: true,
          ...(catMap.get(brief.categorySlug) && {
            category: catMap.get(brief.categorySlug),
          }),
        },
      }),
    });
    createdCount++;
    console.log(`Brief dibuat: ${brief.title}`);
  }

  console.log(`Selesai. ${createdCount} brief baru ditambahkan.`);
}

main().catch((err) => {
  console.error("Gagal:", err.message);
  process.exit(1);
});

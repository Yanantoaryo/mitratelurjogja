# Mitra Telur Jogja — Website Dinamis

Next.js 15 (App Router) + **Strapi v5 CMS** (`/admin`) + Tailwind CSS. Transformasi dari landing page statis (lihat `/legacy`) sesuai `PRD.md`.

## Prasyarat

- **Node.js 20 LTS** (atau 22/24).
- **Strapi v5 CMS** berjalan terpisah di port `1337` (atau sesuai `STRAPI_URL`).
- **PostgreSQL** (disarankan untuk Strapi di VPS) & Anthropic API key (untuk auto-artikel).

## Setup Lokal

```bash
# 1. Install dependency (sekalian perbarui lockfile)
npm install

# 2. Salin env dan isi nilainya
cp .env.example .env.local

# 3. Jalankan dev server Next.js
npm run dev
```

- Situs utama: `http://localhost:3000`
- Strapi Admin: `http://localhost:1337/admin` (di production di-proxy lewat Nginx ke `https://mitratelurjogja.com/admin`)

## Struktur

```
app/(site)/        # Halaman publik (Navbar + Footer)
app/api/           # /api/health & /api/generate-article (Claude AI)
components/        # UI & section komponen
lib/cms/           # Strapi REST client, normalizer v5/v4, queries, & types
deploy/            # Konfigurasi Nginx reverse proxy untuk VPS
scripts/           # Seed topic-brief ke Strapi
legacy/            # Situs statis lama (referensi konten)
```

## Deploy ke VPS (Dokploy + Strapi v5 + Traefik)

Lihat dokumentasi lengkap arsitektur produksi, alur update/redesign, env var, dan operasional cron di `STRAPI_MIGRATION_GUIDE.md` serta template stack di `deploy/docker-compose.dokploy.yml`.

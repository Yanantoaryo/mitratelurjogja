# Panduan & Dokumentasi Infrastruktur — Mitra Telur Jogja (`mitratelurjogja.com`)

Dokumentasi arsitektur produksi website **Mitra Telur Jogja** yang berjalan di VPS Ubuntu (Dokploy + Traefik) dengan **Next.js 15** dan **Strapi v5 CMS (`/admin`)**.

---

## Arsitektur Produksi

Seluruh layanan berjalan di atas Docker Compose melalui **Dokploy** (`deploy/docker-compose.dokploy.yml`) dan dihubungkan ke `dokploy-network` agar dilayani oleh **Traefik v3** (`dokploy-traefik`):

| Komponen | Container | Port Internal | Keterangan |
|---|---|---|---|
| Website Utama | `mtj-web` | `3000` | Next.js 15 (`output: "standalone"`), ISR 60 detik |
| CMS Admin & API | `mtj-strapi` | `1337` | Strapi v5.68 + 9 Content-Type otomatis, media di volume `strapi_uploads` |
| Database CMS | `mtj-strapi-db` | `5432` | PostgreSQL 16 Alpine, data di volume `strapi_pgdata` |
| Reverse Proxy & SSL | `dokploy-traefik` | `80`, `443` | Routing domain + Let's Encrypt SSL otomatis via `/etc/dokploy/traefik/dynamic/mitratelurjogja.yml` |

### Pembagian Routing Traefik (`deploy/traefik-mitratelurjogja.yml`)
- `/api/health` dan `/api/generate-article` → **`mtj-web:3000`** *(prioritas `100` agar tidak ketimpa `/api/` Strapi)*
- `/admin`, `/uploads`, `/api/`, dan route internal admin Strapi → **`mtj-strapi:1337`** *(prioritas `50`)*
- Semua path halaman publik (`/`, `/produk`, `/blog`, `/galeri`, `/tentang`, `/kontak`, `/sitemap.xml`, `/robots.txt`) → **`mtj-web:3000`** *(prioritas `10`)*

---

## Alur Update / Redesign Website

1. Edit kode atau desain Next.js di repo lokal (`app/`, `components/`, `tailwind.config.ts`, dll.).
2. Verifikasi lokal:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```
3. Commit & push ke branch `main`:
   ```bash
   git add .
   git commit -m "chore: update desain/fitur"
   git push origin main
   ```
4. Buka dashboard **Dokploy** → project **`mitra-telur-jogja`** → klik **`Deploy`**.
   - Data database & media Strapi tetap aman karena tersimpan di volume persisten (`strapi_pgdata` & `strapi_uploads`).
   - Selama folder `deploy/strapi/` tidak diubah, Docker hanya me-rebuild container `mtj-web`.

---

## Daftar File Penting Deployment

- [`Dockerfile`](Dockerfile) — Build Next.js standalone (`node:24-alpine`, `NODE_OPTIONS=--max-old-space-size=768`).
- [`deploy/docker-compose.dokploy.yml`](deploy/docker-compose.dokploy.yml) — Stack Compose (`strapi-db`, `strapi`, `web`).
- [`deploy/strapi/Dockerfile`](deploy/strapi/Dockerfile) — Scaffold Strapi v5.68 (`node:22-alpine`) + driver `pg` + auto-generate 9 Content-Type.
- [`deploy/bootstrap-strapi-schemas.mjs`](deploy/bootstrap-strapi-schemas.mjs) — Generator 9 skema Content-Type Strapi (`product`, `advantage`, `testimonial`, `faq`, `article-category`, `article`, `topic-brief`, `gallery-image`, `site-setting`).
- [`deploy/traefik-mitratelurjogja.yml`](deploy/traefik-mitratelurjogja.yml) — File konfigurasi dynamic Traefik (`/etc/dokploy/traefik/dynamic/mitratelurjogja.yml`).
- [`deploy/nginx-mitratelurjogja.conf`](deploy/nginx-mitratelurjogja.conf) — Referensi opsional jika suatu saat pindah ke VPS tanpa Dokploy/Traefik.

---

## Environment Variables (Di Tab Environment Dokploy)

```env
COMPOSE_PARALLEL_LIMIT=1
STRAPI_DB_PASSWORD=<password_postgres_strapi>
STRAPI_APP_KEYS=<key1>,<key2>
STRAPI_API_TOKEN_SALT=<salt>
STRAPI_ADMIN_JWT_SECRET=<secret>
STRAPI_TRANSFER_TOKEN_SALT=<salt>
STRAPI_JWT_SECRET=<secret>
STRAPI_ENCRYPTION_KEY=<key>
CRON_SECRET=<secret_cron>
NEXT_PUBLIC_SITE_URL=https://mitratelurjogja.com
NEXT_PUBLIC_STRAPI_URL=https://mitratelurjogja.com
STRAPI_API_TOKEN=<token_full_access_dari_strapi_admin>
ANTHROPIC_API_KEY=<api_key_anthropic>
NEXT_PUBLIC_GA_ID=<G-XXXXXXXXXX>
```

---

## Operasional Rutin di VPS

### 1. Seed Topic Brief (jika ada tambahan brief baru di `scripts/seed-briefs.mjs`)
```bash
C="/etc/dokploy/compose/website-mitra-telur-jogja-mitratelurjogja-y6x4lv/code"
T=$(sudo docker exec mtj-web printenv STRAPI_API_TOKEN)
sudo docker run --rm --network dokploy-network \
  -e STRAPI_URL="http://mtj-strapi:1337" \
  -e STRAPI_API_TOKEN="$T" \
  -v "$C:/app" -w /app node:22-alpine \
  node scripts/seed-briefs.mjs
```

### 2. Cron Auto-Artikel Claude (Senin & Kamis 09.00 WIB / `02:00 UTC`)
Script host: `/usr/local/bin/mtj-auto-article.sh`
```sh
#!/bin/sh
docker exec mtj-web wget -qO- -T 300 --header='Authorization: Bearer <CRON_SECRET>' 'http://127.0.0.1:3000/api/generate-article' >> /var/log/mtj-cron.log 2>&1
```
Entri `sudo crontab -l`:
```cron
0 2 * * 1,4 /usr/local/bin/mtj-auto-article.sh
```

### 3. Cek Status & Logs Container
```bash
sudo docker ps --filter "name=mtj-"
sudo docker logs mtj-web --tail 50
sudo docker logs mtj-strapi --tail 50
```

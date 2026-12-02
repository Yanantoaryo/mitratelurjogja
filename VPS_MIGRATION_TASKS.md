# Checklist & Panduan Migrasi VPS (Dokploy) — Mitra Telur Jogja (`mitratelurjogja.com`)

Dokumen ini berisi panduan migrasi website **Mitra Telur Jogja** dari **Vercel** ke **VPS Tencent Cloud (`43.157.241.24`)** yang menjalankan **Dokploy (Docker Swarm + Traefik)** bersama aplikasi POS (`mitratelur.my.id`).

> **PENTING:** Jangan menginstal Nginx atau PM2 langsung di host VPS karena port `80` dan `443` sudah dikelola oleh **Traefik (Dokploy)**. Seluruh aplikasi dijalankan sebagai container di atas Docker Swarm.

---

## 📋 Ringkasan Arsitektur Target

- **VPS Host**: Tencent Cloud (`43.157.241.24`, user `ubuntu`)
- **Orchestrator & Proxy**: Dokploy (`v0.29.13`) + Docker Swarm + Traefik (otomatis Let's Encrypt SSL)
- **Domain Landing Page**: `mitratelurjogja.com` & `www.mitratelurjogja.com`
- **Container Runtime**: `Dockerfile` multi-stage berbasis `node:24-alpine` (`output: "standalone"`, port `3000`, non-root `uid 1001`)
- **Healthcheck**: `GET /api/health`
- **CMS & Media**: Sanity.io Cloud (`cdn.sanity.io`) — tetap di cloud
- **Auto-Artikel Cron**: Endpoint `/api/generate-article` (Claude AI) dipanggil tiap Senin & Kamis pukul `02:00 UTC` (`09:00 WIB`) lewat host cron / Dokploy Schedule

---

## 🛠️ Langkah 1: Persiapan Repo Lokal

- [x] **1.1 Aktifkan `output: "standalone"` di `next.config.mjs`**
- [x] **1.2 Tambah Healthcheck Endpoint (`app/api/health/route.ts`)**
- [x] **1.3 Buat `Dockerfile` (`node:24-alpine`) & `.dockerignore`**
- [x] **1.4 Verifikasi TypeScript & Build Lokal**
- [ ] **1.5 Commit & Push ke GitHub (`Yanantoaryo/mitratelurjogja`)**

---

## 🚀 Langkah 2: Setup Aplikasi di Dokploy

- [ ] **2.1 Buat Project / Application Baru di Dashboard Dokploy**
  - Tipe: **Application**
  - Provider: **GitHub** → pilih repo `Yanantoaryo/mitratelurjogja` (branch `main`)
  - Build Type: **Dockerfile** (`Dockerfile` di root repo)

- [ ] **2.2 Isi Environment Variables & Build-time Variables**
  Di tab **Environment** aplikasi Dokploy, masukkan variabel berikut:
  ```env
  NEXT_PUBLIC_SANITY_PROJECT_ID=...
  NEXT_PUBLIC_SANITY_DATASET=production
  NEXT_PUBLIC_SANITY_API_VERSION=2024-10-01
  NEXT_PUBLIC_SITE_URL=https://mitratelurjogja.com
  NEXT_PUBLIC_GA_ID=...
  SANITY_API_WRITE_TOKEN=...
  ANTHROPIC_API_KEY=...
  CRON_SECRET=...
  ```
  > Pastikan variabel `NEXT_PUBLIC_*` juga tersedia saat build (**Build-time Arguments** di Dokploy) karena Next.js melakukan prerender halaman Sanity dan menyematkan config Studio saat `npm run build`.

- [ ] **2.3 Atur Replicas & Resource**
  - Port internal container: `3000`
  - Replicas: `1`

- [ ] **2.4 Klik Deploy & Cek Logs Build**
  - Pastikan container berstatus `healthy` (`GET /api/health` → `200 OK`).

---

## 🌐 Langkah 3: Domain, DNS, & SSL (Traefik / Cloudflare)

- [ ] **3.1 Tambahkan Domain di Tab Domains Dokploy**
  - Domain utama: `mitratelurjogja.com` → Container Port `3000`, HTTPS **ON** (Let's Encrypt)
  - Subdomain `www`: `www.mitratelurjogja.com` → Container Port `3000`, HTTPS **ON** (redirect `308` ke apex sudah ditangani otomatis oleh `next.config.mjs`)

- [ ] **3.2 Update DNS `mitratelurjogja.com` (JagoanHosting / Cloudflare)**
  - Ubah **A Record** `@` dari `76.76.21.21` (Vercel) ke `43.157.241.24`
  - Ubah **A Record / CNAME** `www` mengarah ke `43.157.241.24` / `mitratelurjogja.com`
  - *(Opsional jika lewat Cloudflare)*: SSL/TLS mode **Full (strict)**, Rocket Loader **OFF**, Email Obfuscation **OFF**, dan bypass cache untuk `/api/*` serta `/studio*`.

- [ ] **3.3 Cek CORS Origin di Sanity Manage**
  - Pastikan `https://mitratelurjogja.com` sudah terdaftar di **Sanity Manage → API → CORS Origins** (dengan *Allow credentials* aktif untuk `/studio`).

---

## ⏰ Langkah 4: Setup Cron Auto-Artikel (`/api/generate-article`)

Menggantikan Vercel Cron (`0 2 * * 1,4` — Senin & Kamis jam 02:00 UTC / 09:00 WIB). Memanggil langsung lewat host VPS ke Traefik lokal agar tidak terkena batas timeout proxy eksternal (eksekusi Opus memakan ~30–60 detik):

- [ ] **4.1 Pasang Cron di Host VPS (atau Dokploy Schedules)**
  ```bash
  0 2 * * 1,4 curl -fsS --max-time 300 -X GET "https://mitratelurjogja.com/api/generate-article" --resolve mitratelurjogja.com:443:127.0.0.1 -H "Authorization: Bearer <CRON_SECRET>" >> /var/log/mtj-cron-article.log 2>&1
  ```

---

## ✅ Langkah 5: Verifikasi Akhir & Cleanup

- [ ] Cek `https://mitratelurjogja.com` dan `https://mitratelurjogja.com/api/health`
- [ ] Cek redirect `https://www.mitratelurjogja.com` → `https://mitratelurjogja.com`
- [ ] Cek login & buka `https://mitratelurjogja.com/studio`
- [ ] Uji manual endpoint `/api/generate-article` dengan header `Authorization: Bearer <CRON_SECRET>`
- [ ] Nonaktifkan / lepas domain dari project lama di dashboard Vercel

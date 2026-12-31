# Panduan Migrasi VPS Sumopod & Strapi CMS (`mitratelurjogja.com`)

Panduan ini disusun khusus mengikuti kode Next.js di repo ini yang sudah dimigrasikan dari Sanity ke **Strapi v5**.

---

## 1. Backup Data Sebelum Pindah (Belum Sentuh DNS)

1. **Backup Kode & Env:**
   - Jalankan `npm install` di lokal untuk memperbarui `package-lock.json` setelah migrasi dependency.
   - Commit & push repo ini ke GitHub.
   - Simpan salinan `.env.local` Anda (terutama `ANTHROPIC_API_KEY`, `CRON_SECRET`, `NEXT_PUBLIC_GA_ID`).
2. **Backup Konten Lama (jika sudah ada isi di Sanity):**
   - Jika sebelumnya sudah mengisi konten di Sanity, export dataset dari Sanity (`npx sanity dataset export production backup-sanity.tar.gz`) atau catat isi produk, FAQ, testimoni, dan artikel yang ingin dipindahkan ke Strapi.

---

## 2. Siapkan Fondasi Server di VPS Sumopod

Login ke VPS via SSH (`ssh root@<IP_VPS>`):

```bash
sudo apt update && sudo apt upgrade -y
```

### A. Tambah Swap (Wajib jika RAM VPS <= 2 GB agar build Strapi/Next.js tidak OOM)
```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### B. Install Node.js 20 LTS, PM2, Nginx, & PostgreSQL
```bash
# Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs postgresql postgresql-contrib nginx git

# PM2
sudo npm install -g pm2
```

### C. Buat Database PostgreSQL untuk Strapi
```bash
sudo -u postgres psql
```
Di dalam prompt `postgres=#`:
```sql
CREATE DATABASE strapi_mtj;
CREATE USER strapi_user WITH ENCRYPTED PASSWORD 'GANTI_PASSWORD_KUAT';
GRANT ALL PRIVILEGES ON DATABASE strapi_mtj TO strapi_user;
\c strapi_mtj
GRANT ALL ON SCHEMA public TO strapi_user;
\q
```

---

## 3. Install & Jalankan Strapi v5 di VPS (Port `1337`)

```bash
sudo mkdir -p /var/www/strapi-cms
sudo chown -R $USER:$USER /var/www/strapi-cms
cd /var/www/strapi-cms

npx create-strapi@latest . --no-run
```
Saat ditanya wizard:
- **Database**: pilih `postgres` (`strapi_mtj`, user `strapi_user`, host `127.0.0.1`, port `5432`).
- **Start with example structure?** pilih `No`.

### Konfigurasi `config/server.ts` (atau `config/server.js`)
Pastikan `url` mengarah ke domain publik agar path `/admin` dan `/uploads` terbaca benar di balik Nginx:

```js
module.exports = ({ env }) => ({
  host: env('HOST', '127.0.0.1'),
  port: env.int('PORT', 1337),
  url: env('PUBLIC_URL', 'https://mitratelurjogja.com'),
  proxy: true,
  app: {
    keys: env.array('APP_KEYS'),
  },
});
```

### Build & Jalankan Strapi dengan PM2
```bash
cd /var/www/strapi-cms
NODE_ENV=production npm run build
pm2 start npm --name "strapi" -- run start
pm2 save
```

Cek lokal di VPS:
```bash
curl -I http://127.0.0.1:1337/admin
```

---

## 4. Deploy Next.js di VPS (Port `3000`)

```bash
sudo mkdir -p /var/www/mitratelurjogja
sudo chown -R $USER:$USER /var/www/mitratelurjogja
git clone <URL_REPO_GITHUB_ANDA> /var/www/mitratelurjogja
cd /var/www/mitratelurjogja

cp .env.example .env.local
nano .env.local
```

Isi minimal di `.env.local`:
```env
STRAPI_URL=http://127.0.0.1:1337
NEXT_PUBLIC_STRAPI_URL=https://mitratelurjogja.com
STRAPI_API_TOKEN=
ANTHROPIC_API_KEY=...
CRON_SECRET=...
NEXT_PUBLIC_SITE_URL=https://mitratelurjogja.com
NEXT_PUBLIC_GA_ID=...
```
*(Isi `STRAPI_API_TOKEN` setelah Anda membuat API Token di Langkah 7.)*

Lalu build dan jalankan dengan PM2:
```bash
npm install
npm run build
pm2 start npm --name "mtj-web" -- run start
pm2 save
pm2 startup
```

Cek lokal di VPS:
```bash
curl -s http://127.0.0.1:3000/api/health
```

---

## 5. Pasang Reverse Proxy Nginx

Salin file template dari repo (`deploy/nginx-mitratelurjogja.conf`) ke Nginx:

```bash
sudo cp /var/www/mitratelurjogja/deploy/nginx-mitratelurjogja.conf /etc/nginx/sites-available/mitratelurjogja.com
sudo ln -s /etc/nginx/sites-available/mitratelurjogja.com /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

> File Nginx ini sudah memisahkan `/api/health` dan `/api/generate-article` (ke Next.js port `3000`) agar **tidak tertimpa** oleh `/api/` milik Strapi (port `1337`).

---

## 6. Arahkan DNS & Pasang SSL (HTTPS)

1. Masuk ke panel DNS (Jagoan Hosting / Cloudflare):
   - Ubah **A Record** `@` → IP Public VPS Sumopod.
   - Ubah **A Record** `www` → IP Public VPS Sumopod.
   - Tunggu propagasi (5–30 menit). Cek dengan `dig +short mitratelurjogja.com`.
2. Pasang SSL Certbot:
   ```bash
   sudo apt install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d mitratelurjogja.com -d www.mitratelurjogja.com
   ```

---

## 7. Setup Content-Type, Permission, & Seed Data di `https://mitratelurjogja.com/admin`

### Cara Cepat (1 Perintah — Otomatis Buat 9 Content-Type)
Setelah Strapi terpasang di `/var/www/strapi-cms` dan repo Next.js sudah di-clone di `/var/www/mitratelurjogja`, jalankan:

```bash
node /var/www/mitratelurjogja/deploy/bootstrap-strapi-schemas.mjs /var/www/strapi-cms
cd /var/www/strapi-cms
NODE_ENV=production npm run build
pm2 restart strapi
```

Lalu buka `https://mitratelurjogja.com/admin` dan buat akun **Super Admin** pertama Anda.

*(Referensi daftar ke-9 Content-Type yang dibuat oleh script di atas:)*

1. **Product** (`product` / `products`):
   - `name` (Short text, Required)
   - `slug` (UID, attached to `name`, Required)
   - `description` (Long text)
   - `image` (Media - Single image)
   - `price` (Number - integer)
   - `unit` (Short text)
   - `availability` (Enumeration: `InStock`, `OutOfStock`, `PreOrder`)
   - `order` (Number - integer)
2. **Advantage** (`advantage` / `advantages`):
   - `title` (Short text, Required), `description` (Long text), `icon` (Short text), `order` (Number - integer)
3. **Testimonial** (`testimonial` / `testimonials`):
   - `name` (Short text, Required), `role` (Short text), `quote` (Long text, Required), `photo` (Media - Single image), `rating` (Number - integer), `order` (Number - integer)
4. **Faq** (`faq` / `faqs`):
   - `question` (Short text, Required), `answer` (Long text, Required), `order` (Number - integer)
5. **Article Category** (`article-category` / `article-categories`):
   - `title` (Short text, Required), `slug` (UID, attached to `title`, Required), `description` (Long text)
6. **Article** (`article` / `articles`, Draft & Publish ON):
   - `title` (Short text, Required), `slug` (UID, attached to `title`, Required), `excerpt` (Long text), `coverImage` (Media - Single image), `coverAlt` (Short text), `body` (Rich text - Blocks), `category` (Relation Many-to-One -> Article Category), `tags` (JSON), `author` (Short text), `source` (Enumeration: `manual`, `claude-ai`)
7. **Topic Brief** (`topic-brief` / `topic-briefs`):
   - `title` (Short text, Required), `topic` (Long text, Required), `keywords` (JSON), `category` (Relation Many-to-One -> Article Category), `active` (Boolean, default `true`), `lastUsedAt` (Datetime)
8. **Gallery Image** (`gallery-image` / `gallery-images`):
   - `title` (Short text, Required), `image` (Media - Single image, Required), `alt` (Short text), `category` (Enumeration: `kegiatan`, `produk`, `event`, `kunjungan-farm`), `takenAt` (Date), `order` (Number - integer)
9. **Site Setting** (**Single Type**: `site-setting`):
   - `businessName` (Short text), `tagline` (Short text), `description` (Long text), `address` (Short text), `geo` (JSON), `phones` (JSON), `openingHours` (JSON), `socials` (JSON), `stats` (JSON)

### Permission & API Token
1. **Settings → Users & Permissions Plugin → Roles → Public**:
   - Centang `find` dan `findOne` untuk: `Product`, `Advantage`, `Testimonial`, `Faq`, `Article-category`, `Article`, `Gallery-image`, dan `find` untuk `Site-setting`.
   - **Jangan** centang `Topic-brief` untuk Public.
2. **Settings → API Tokens → Create new API Token**:
   - Name: `nextjs-auto-article`
   - Token type: `Full access` (atau Custom dengan izin read/update `Topic-brief`, create `Article`, read `Article-category`).
   - Salin token ke `STRAPI_API_TOKEN` di `/var/www/mitratelurjogja/.env.local`, lalu restart Next.js (`pm2 restart mtj-web`).

### Seed Topic Brief & Aktifkan Cron Auto-Artikel
```bash
cd /var/www/mitratelurjogja
npm run seed:briefs
```
Pasang cron (`crontab -e`) untuk auto-artikel Senin & Kamis jam 09:00 WIB (`02:00 UTC`):
```bash
0 2 * * 1,4 curl -fsS --max-time 300 "https://mitratelurjogja.com/api/generate-article" -H "Authorization: Bearer <CRON_SECRET>" >> /var/log/mtj-cron-article.log 2>&1
```

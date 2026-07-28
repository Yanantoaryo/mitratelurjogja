import Container from "@/components/Container";
import Reveal from "@/components/Reveal";
import type { SiteSettings } from "@/sanity/lib/types";

/*
  Segmen yang dilayani — deskriptif, bukan metrik. Aman ditayangkan karena
  tidak mengklaim jumlah apa pun.
*/
const SEGMENT_CHIPS = [
  "SPPG",
  "Katering",
  "Restoran",
  "Grosir",
  "UMKM",
  "Retail",
  "Toko Madura",
];

/* Lima kabupaten/kota — seluruh wilayah administratif DIY. */
const AREAS = [
  "Sleman",
  "Bantul",
  "Kota Yogyakarta",
  "Kulon Progo",
  "Gunungkidul",
];

/**
 * Blok bukti.
 *
 * PENTING — kenapa tidak ada angka bawaan di sini:
 * versi sebelumnya memakai FALLBACK_STATS ("200+ Mitra Aktif", "100% Gratis
 * Ongkir", "0 Minimal Pembelian") yang komentarnya sendiri hanya menyebut
 * "angka dari halaman lama" — tidak ada sumber yang bisa diverifikasi. Judul
 * section pun menuliskan "200+" secara hardcoded, sehingga tetap tampil
 * meski owner sudah mengganti angkanya lewat Sanity.
 *
 * Sekarang: angka HANYA muncul kalau owner mengisinya di siteSettings.stats,
 * dan judulnya tidak pernah menyebut angka apa pun. Kalau kosong, section
 * tetap utuh dengan bukti kualitatif (wilayah + segmen) tanpa mengarang
 * metrik.
 */
export default function Stats({ settings }: { settings: SiteSettings | null }) {
  const stats = settings?.stats?.filter((s) => s.value && s.label) ?? [];

  return (
    <section id="mitra" className="section bg-surface-dark">
      <Container>
        <div className="split">
          <Reveal className="split-copy">
            <h2 className="font-display text-3xl font-black leading-[1.1] tracking-[-0.02em] text-white md:text-[2.5rem] md:leading-[1.08]">
              Mengantar ke seluruh Daerah Istimewa Yogyakarta
            </h2>
            <p className="mt-4 text-white/70">
              Lima kabupaten dan kota, satu tarif ongkir: gratis. Dari dapur
              katering besar sampai pembeli satu peti untuk rumah.
            </p>
          </Reveal>

          <Reveal delay={120}>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-4">
              {AREAS.map((area) => (
                <li
                  key={area}
                  className="border-b border-white/15 pb-3 text-sm font-semibold text-white/85"
                >
                  {area}
                </li>
              ))}
            </ul>

            <p className="mt-10 text-xs font-bold uppercase tracking-[0.14em] text-white/50">
              Segmen yang dilayani
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {SEGMENT_CHIPS.map((chip) => (
                <li
                  key={chip}
                  className="rounded-pill border border-white/20 px-4 py-1.5 text-xs font-semibold text-white/80"
                >
                  {chip}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        {/* Hanya dirender bila owner benar-benar mengisi angkanya. */}
        {stats.length > 0 && (
          <dl className="mt-16 grid gap-8 border-t border-white/15 pt-10 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, i) => (
              <Reveal key={stat.label} delay={i * 100}>
                <dt className="sr-only">{stat.label}</dt>
                <dd>
                  <span className="block font-display text-4xl font-black tracking-tight text-brand-yellow md:text-5xl">
                    {stat.value}
                  </span>
                  <span className="mt-2 block text-sm text-white/70">
                    {stat.label}
                  </span>
                </dd>
              </Reveal>
            ))}
          </dl>
        )}
      </Container>
    </section>
  );
}

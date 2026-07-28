import { Truck, ShieldCheck, Building2, CalendarClock } from "lucide-react";
import Container from "@/components/Container";
import Reveal from "@/components/Reveal";

const SERVICES = [
  {
    Icon: Truck,
    title: "Gratis ongkir se-DIY",
    description:
      "Pengiriman gratis ke seluruh Daerah Istimewa Yogyakarta, langsung ke lokasi Anda, tanpa biaya tersembunyi.",
  },
  {
    Icon: ShieldCheck,
    title: "Garansi telur pecah",
    description:
      "Telur yang pecah atau retak saat diterima kami ganti. Kerugian pengiriman bukan tanggungan Anda.",
  },
  {
    Icon: Building2,
    title: "Layanan B2B & grosir",
    description:
      "Penawaran khusus untuk restoran, hotel, kafe, katering, dan toko grosir dengan pasokan rutin.",
  },
  {
    Icon: CalendarClock,
    title: "Harga diperbarui harian",
    description:
      "Harga mengikuti pasar dan diperbarui tiap hari, jadi Anda selalu bisa membandingkan sebelum memesan.",
  },
];

/**
 * Diptych arah balik. Empat layanan disusun 2×2 di sisi bukti; garis
 * pemisah atas dihapus karena Split Studio memakai gutter sebagai
 * pemisah, bukan rule.
 */
export default function Services() {
  return (
    <section id="layanan" className="section bg-white">
      <Container>
        <div className="split split-flip">
          <Reveal className="split-copy">
            <h2 className="section-title">Lebih dari sekadar menjual telur</h2>
            <p className="mt-4 text-ink-mid">
              Pengadaan telur yang bisa diandalkan bukan cuma soal barangnya —
              tapi soal apa yang terjadi kalau ada yang meleset.
            </p>
          </Reveal>

          <Reveal as="ul" delay={120} className="grid gap-8 sm:grid-cols-2">
            {SERVICES.map(({ Icon, title, description }) => (
              <li key={title}>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-brand bg-tint-100 text-ink">
                  <Icon size={21} aria-hidden />
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-ink">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-mid">
                  {description}
                </p>
              </li>
            ))}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

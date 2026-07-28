import { MessageCircle } from "lucide-react";
import Container from "@/components/Container";
import Reveal from "@/components/Reveal";
import { WA_URL } from "@/lib/site";

const STEPS = [
  {
    title: "Hubungi via WhatsApp",
    description:
      "Chat ke nomor kami. Tanyakan stok, jenis produk, dan harga hari itu.",
  },
  {
    title: "Pilih produk & jumlah",
    description:
      "Tentukan telur ayam komersial atau telur omega, beserta jumlahnya.",
  },
  {
    title: "Konfirmasi pesanan & alamat",
    description:
      "Kirim detail pesanan dan alamat lengkap tujuan pengiriman.",
  },
  {
    title: "Telur diantar ke lokasi",
    description:
      "Kami antar langsung. Gratis ongkir, dan telur pecah di perjalanan kami ganti.",
  },
];

/**
 * Diptych arah balik. Empat langkah disusun sebagai daftar bernomor
 * vertikal, bukan grid empat kartu — di dalam separuh layar, kartu
 * sejajar akan terlalu sempit untuk dibaca.
 */
export default function HowToOrder() {
  return (
    <section id="cara-order" className="section bg-cream-2">
      <Container>
        <div className="split split-flip">
          <Reveal className="split-copy">
            <h2 className="section-title">Empat langkah, selesai lewat chat</h2>
            <p className="mt-4 text-ink-mid">
              Tidak ada form, tidak ada pendaftaran akun. Pemesanan berjalan
              di WhatsApp dari awal sampai barang sampai.
            </p>
            <a
              href={WA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary mt-8"
            >
              <MessageCircle size={16} aria-hidden /> Mulai pesan sekarang
            </a>
          </Reveal>

          <Reveal as="ol" delay={120} className="space-y-8">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-5">
                <span
                  aria-hidden
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-yellow font-display text-base font-extrabold text-ink"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-bold text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-mid">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

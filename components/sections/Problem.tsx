import Image from "next/image";
import { X, Check } from "lucide-react";
import Container from "@/components/Container";
import Reveal from "@/components/Reveal";

const PAINS = [
  {
    title: "Stok tidak pasti",
    description:
      "Supplier kehabisan stok mendadak, dan operasional dapur ikut berhenti.",
  },
  {
    title: "Telur pecah saat dikirim",
    description:
      "Telur tiba retak atau pecah, tanpa jaminan penggantian dari supplier.",
  },
  {
    title: "Harga tidak transparan",
    description:
      "Harga berubah tanpa pemberitahuan dan sulit dibandingkan antar supplier.",
  },
  {
    title: "Ongkir mahal",
    description:
      "Biaya kirim memotong margin, apalagi untuk pemesanan rutin tiap minggu.",
  },
];

const SOLUTIONS = [
  "Stok tersedia dan siap kirim setiap hari",
  "Telur pecah saat diterima kami ganti",
  "Harga transparan, diperbarui setiap hari",
  "Gratis ongkir ke seluruh DIY",
];

/**
 * Diptych kedua, arah dibalik dari Hero: teks di kanan, daftar masalah di
 * kiri (urutan DOM tetap teks-dulu agar urutan baca benar). Ditutup panel
 * solusi gelap yang juga berbentuk diptych — klaim di satu sisi, armada
 * sungguhan di sisi lain.
 */
export default function Problem() {
  return (
    <section className="section bg-white">
      <Container>
        <div className="split split-flip split-center">
          <Reveal className="split-copy">
            <h2 className="section-title">
              Sulit menemukan supplier telur yang bisa diandalkan?
            </h2>
            <p className="mt-4 text-ink-mid">
              Empat keluhan ini muncul berulang dari bisnis makanan maupun
              pembeli rumah tangga di Yogyakarta.
            </p>
          </Reveal>

          <Reveal as="ul" delay={120} className="grid gap-6 sm:grid-cols-2">
            {PAINS.map((pain) => (
              <li key={pain.title}>
                <X
                  size={18}
                  aria-hidden
                  className="text-ink-muted"
                />
                <p className="mt-3 font-bold text-ink">{pain.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-mid">
                  {pain.description}
                </p>
              </li>
            ))}
          </Reveal>
        </div>

        <Reveal className="mt-16 overflow-hidden rounded-card bg-surface-dark md:mt-20">
          <div className="grid lg:grid-cols-2">
            <div className="p-8 md:p-12 lg:self-center">
              <h3 className="font-display text-2xl font-black leading-tight text-white md:text-3xl">
                Empat keluhan itu, empat jawaban.
              </h3>
              <ul className="mt-6 space-y-3">
                {SOLUTIONS.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <Check
                      size={18}
                      aria-hidden
                      className="mt-0.5 shrink-0 text-brand-yellow"
                    />
                    <span className="text-sm leading-relaxed text-white/85">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative min-h-64 lg:min-h-full">
              <Image
                src="/img/delivery-van.jpg"
                alt="Armada Mitra Telur Jogja penuh peti telur siap diantar"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

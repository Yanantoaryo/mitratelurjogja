import Image from "next/image";
import Container from "@/components/Container";
import Reveal from "@/components/Reveal";

const SEGMENTS = [
  {
    image: "/img/tray-eggs.jpg",
    imageAlt: "Peti telur dalam jumlah besar untuk pasokan bisnis",
    kicker: "B2B — untuk bisnis",
    title: "Pasokan rutin untuk dapur yang tidak boleh berhenti",
    description:
      "Kami menjadi pemasok tetap untuk bisnis kuliner dan distribusi yang butuh telur dalam jumlah besar dengan jadwal tetap. Tersedia harga kerja sama dan kesepakatan jangka panjang.",
    tags: ["Restoran", "Hotel", "Kafe", "Katering", "Grosir"],
  },
  {
    image: "/img/bowl-eggs.jpg",
    imageAlt: "Semangkuk telur segar untuk kebutuhan rumah tangga",
    kicker: "B2C — untuk rumah tangga",
    title: "Beli seperlunya, tanpa minimal pembelian",
    description:
      "Tidak harus berskala bisnis. Pembeli rumah tangga dilayani dengan syarat yang sama — pesan sesuai kebutuhan, diantar ke rumah, ongkir tetap gratis.",
    tags: ["Rumah tangga", "Pembelian satuan", "Tanpa minimal order"],
  },
];

/**
 * Dua diptych berurutan yang arahnya berlawanan — B2B teks-kiri, B2C
 * teks-kanan. Pergantian arah inilah ritme utama Split Studio; di sinilah
 * ia paling terlihat.
 */
export default function Audience() {
  return (
    <section id="pelanggan" className="section bg-white">
      <Container>
        <Reveal className="split-copy">
          <h2 className="section-title">Dua skala, satu standar</h2>
        </Reveal>

        <div className="mt-14 space-y-16 md:mt-16 md:space-y-24">
          {SEGMENTS.map((segment, i) => (
            <div
              key={segment.kicker}
              className={`split split-center${i % 2 === 0 ? " split-flip" : ""}`}
            >
              <Reveal className="split-copy">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-muted">
                  {segment.kicker}
                </p>
                <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight text-ink md:text-3xl">
                  {segment.title}
                </h3>
                <p className="mt-4 text-ink-mid">{segment.description}</p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {segment.tags.map((tag) => (
                    <li
                      key={tag}
                      className="rounded-pill bg-cream-3 px-3 py-1.5 text-xs font-semibold text-ink-mid"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              </Reveal>

              <Reveal delay={120}>
                <div className="relative aspect-[4/3] overflow-hidden rounded-card">
                  <Image
                    src={segment.image}
                    alt={segment.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover"
                  />
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

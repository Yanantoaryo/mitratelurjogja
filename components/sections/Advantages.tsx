import Container from "@/components/Container";
import Icon from "@/components/Icon";
import Reveal from "@/components/Reveal";
import type { Advantage } from "@/sanity/lib/types";

/**
 * Diptych: pernyataan posisi di kiri, daftar keunggulan di kanan.
 * Sebelumnya berupa grid tiga kartu — diganti daftar karena Split Studio
 * memisahkan dengan gutter, bukan dengan kotak bertumpuk.
 */
export default function Advantages({ items }: { items: Advantage[] }) {
  if (items.length === 0) return null;

  return (
    <section id="keunggulan" className="section bg-cream-2">
      <Container>
        <div className="split">
          <Reveal className="split-copy">
            <h2 className="section-title">
              Mengapa memilih Mitra Telur Jogja?
            </h2>
            <p className="mt-4 text-ink-mid">
              Komitmen kami berhenti di hal yang bisa diukur pelanggan sendiri
              — kesegaran, ketepatan kirim, dan harga yang bisa dicek harian.
            </p>
          </Reveal>

          <Reveal as="ul" delay={120} className="grid gap-8 sm:grid-cols-2">
            {items.map((item) => (
              <li key={item._id}>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-brand bg-tint-100 text-ink">
                  <Icon name={item.icon} />
                </span>
                <h3 className="mt-4 font-bold text-ink">{item.title}</h3>
                {item.description && (
                  <p className="mt-2 text-sm leading-relaxed text-ink-mid">
                    {item.description}
                  </p>
                )}
              </li>
            ))}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

import Link from "next/link";
import Container from "@/components/Container";
import ProductCard from "@/components/ProductCard";
import Reveal from "@/components/Reveal";
import type { Product } from "@/lib/cms/types";

/**
 * Diptych: pernyataan + jalan keluar ke katalog di kiri, kartu produk
 * ditumpuk satu kolom di kanan. Satu kolom dipilih agar rasio 4:3 pada
 * gambar produk tetap terbaca — dua kolom di dalam separuh layar membuat
 * kartu terlalu sempit.
 */
export default function Products({ items }: { items: Product[] }) {
  return (
    <section id="produk" className="section bg-cream-2">
      <Container>
        <div className="split">
          <Reveal className="split-copy">
            <h2 className="section-title">Pilihan telur berkualitas tinggi</h2>
            <p className="mt-4 text-ink-mid">
              Telur ayam komersial dan telur omega. Harga lebih murah mulai
              satu peti (15&nbsp;kg), dengan penawaran terpisah untuk
              pembelian B2B.
            </p>
            {items.length > 0 && (
              <Link href="/produk" className="btn-chip mt-8">
                Lihat semua produk
              </Link>
            )}
          </Reveal>

          {items.length === 0 ? (
            <Reveal
              delay={120}
              className="rounded-card border border-dashed border-ink/20 px-6 py-12 text-center text-sm text-ink-muted"
            >
              Produk belum tersedia. Tambahkan lewat panel Admin.
            </Reveal>
          ) : (
            <Reveal as="ul" delay={120} className="grid gap-6">
              {items.map((product) => (
                <li key={product.id} className="flex">
                  <ProductCard product={product} />
                </li>
              ))}
            </Reveal>
          )}
        </div>
      </Container>
    </section>
  );
}

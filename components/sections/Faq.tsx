import { ChevronDown } from "lucide-react";
import Container from "@/components/Container";
import Reveal from "@/components/Reveal";
import { WA_URL } from "@/lib/site";
import type { Faq as FaqType } from "@/sanity/lib/types";

/**
 * Diptych penutup: pertanyaan di sisi bukti, jalan keluar ke WhatsApp di
 * sisi teks. Accordion memakai <details>/<summary> asli — buka-tutupnya
 * bekerja tanpa JavaScript.
 */
export default function Faq({ items }: { items: FaqType[] }) {
  if (items.length === 0) return null;

  return (
    <section id="faq" className="section bg-white">
      <Container>
        <div className="split split-flip">
          <Reveal className="split-copy">
            <h2 className="section-title">Pertanyaan yang sering ditanyakan</h2>
            <p className="mt-4 text-ink-mid">
              Belum menemukan jawabannya?{" "}
              <a
                href={WA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-ink underline decoration-brand-yellow decoration-2 underline-offset-4 hover:decoration-4"
              >
                Tanyakan langsung lewat WhatsApp.
              </a>
            </p>
          </Reveal>

          <Reveal delay={120} className="divide-y divide-ink/10 border-y border-ink/10">
            {items.map((item) => (
              <details key={item._id} className="group py-5">
                <summary className="focus-ring flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-ink marker:content-none">
                  {item.question}
                  <ChevronDown
                    size={18}
                    aria-hidden
                    className="shrink-0 text-ink-muted transition-transform duration-200 group-open:rotate-180"
                  />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-ink-mid">
                  {item.answer}
                </p>
              </details>
            ))}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

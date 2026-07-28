import JsonLd from "@/components/JsonLd";
import Advantages from "@/components/sections/Advantages";
import Audience from "@/components/sections/Audience";
import Faq from "@/components/sections/Faq";
import FinalCta from "@/components/sections/FinalCta";
import Hero from "@/components/sections/Hero";
import HowToOrder from "@/components/sections/HowToOrder";
import OpeningHours from "@/components/sections/OpeningHours";
import Problem from "@/components/sections/Problem";
import Products from "@/components/sections/Products";
import Services from "@/components/sections/Services";
import Stats from "@/components/sections/Stats";
import Testimonials from "@/components/sections/Testimonials";
import {
  faqPageSchema,
  localBusinessSchema,
  organizationSchema,
} from "@/lib/jsonld";
import { sanityFetch } from "@/sanity/lib/fetch";
import {
  advantagesQuery,
  faqsQuery,
  productsQuery,
  siteSettingsQuery,
  testimonialsQuery,
} from "@/sanity/lib/queries";
import type {
  Advantage,
  Faq as FaqType,
  Product,
  SiteSettings,
  Testimonial,
} from "@/sanity/lib/types";

export default async function HomePage() {
  const [products, advantages, testimonials, faqs, settings] =
    await Promise.all([
      sanityFetch<Product[]>(productsQuery),
      sanityFetch<Advantage[]>(advantagesQuery),
      sanityFetch<Testimonial[]>(testimonialsQuery),
      sanityFetch<FaqType[]>(faqsQuery),
      sanityFetch<SiteSettings | null>(siteSettingsQuery),
    ]);

  return (
    <>
      <JsonLd data={organizationSchema(settings)} />
      <JsonLd data={localBusinessSchema(settings)} />
      {faqs.length > 0 && <JsonLd data={faqPageSchema(faqs)} />}

      {/*
        Macrostructure: Split Studio, dengan satu pengecualian di pembuka.

        Hero SENGAJA bukan diptych: ia full-bleed — montase farm mengisi
        seluruh lebar di balik navbar mengambang, judul rata tengah. Ritme
        diptych baru dimulai di Problem.

        Mulai dari sana, setiap blok utama adalah diptych dan ARAHNYA
        berselang-seling turun halaman — itulah yang membedakan halaman ini
        dari tumpukan section berpadding sama:

          Problem N · Advantages K · Services N · Products K
          Audience N→K · HowToOrder N · Stats K · Faq N
        (K = teks kiri, N = teks kanan)

        Kalau menyisipkan section baru, beri arah yang berlawanan dari
        tetangganya; dua diptych searah berturut-turut mematahkan ritmenya.
      */}
      <Hero />
      <Problem />
      <Advantages items={advantages} />
      <Services />
      <Products items={products} />
      <Audience />
      <HowToOrder />
      <Testimonials items={testimonials} />
      <Stats settings={settings} />
      <Faq items={faqs} />
      <OpeningHours settings={settings} />
      <FinalCta />
    </>
  );
}

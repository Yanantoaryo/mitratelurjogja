export type Availability = "InStock" | "OutOfStock" | "PreOrder";

export interface MediaAsset {
  url: string;
  alt?: string;
  width?: number;
  height?: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: MediaAsset;
  /** Kosong bila owner belum publikasi harga — halaman menampilkan CTA "Tanya Harga". */
  price?: number;
  unit?: string;
  availability?: Availability;
}

export interface Advantage {
  id: string;
  title: string;
  description?: string;
  /** Nama ikon lucide dalam kebab-case, mis. "truck". */
  icon?: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role?: string;
  quote: string;
  photo?: MediaAsset;
  rating?: number;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
}

export interface ArticleCategory {
  id: string;
  title: string;
  slug: string;
  description?: string;
}

export interface ArticleSummary {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  coverImage?: MediaAsset;
  coverAlt?: string;
  author?: string;
  publishedAt: string;
  category?: { title: string; slug: string };
}

/** Node inline Strapi Blocks. */
export interface StrapiInlineNode {
  type: "text" | "link";
  text?: string;
  url?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
  children?: StrapiInlineNode[];
}

/** Node list item Strapi Blocks. */
export interface StrapiListItemNode {
  type: "list-item";
  children: StrapiInlineNode[];
}

/** Node blok tingkat atas Strapi v5 Rich Text (Blocks). */
export interface StrapiBlock {
  type: "paragraph" | "heading" | "list" | "quote" | "image" | "code";
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  format?: "ordered" | "unordered";
  image?: {
    url?: string;
    alternativeText?: string | null;
    caption?: string | null;
    width?: number | null;
    height?: number | null;
  };
  children?: (StrapiInlineNode | StrapiListItemNode)[];
}

export interface Article extends ArticleSummary {
  /** Mendukung Strapi Blocks JSON maupun teks Markdown/polos. */
  body?: StrapiBlock[] | string;
  tags?: string[];
  source?: "manual" | "claude-ai";
}

export interface GalleryImage {
  id: string;
  title: string;
  alt?: string;
  category?: string;
  takenAt?: string;
  url: string;
  width: number;
  height: number;
}

export interface OpeningHours {
  days?: string[];
  opens?: string;
  closes?: string;
}

export interface SiteSettings {
  businessName?: string;
  tagline?: string;
  description?: string;
  address?: string;
  geo?: { lat?: number; lng?: number };
  phones?: string[];
  openingHours?: OpeningHours[];
  socials?: { instagram?: string; facebook?: string; tiktok?: string };
  stats?: { value?: string; label?: string }[];
}

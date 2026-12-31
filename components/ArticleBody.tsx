import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { resolveMediaUrl } from "@/lib/cms/media";
import type {
  StrapiBlock,
  StrapiInlineNode,
  StrapiListItemNode,
} from "@/lib/cms/types";

function renderInline(nodes: StrapiInlineNode[] | undefined): ReactNode {
  if (!nodes?.length) return null;

  return nodes.map((node, idx) => {
    if (node.type === "link") {
      const href = String(node.url ?? "");
      const content = renderInline(node.children);
      const isExternal = /^https?:\/\//.test(href);
      if (!isExternal) {
        return (
          <Link key={idx} href={href} className="text-brand-rust hover:underline">
            {content}
          </Link>
        );
      }
      return (
        <a
          key={idx}
          href={href}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="text-brand-rust hover:underline"
        >
          {content}
        </a>
      );
    }

    let el: ReactNode = node.text ?? "";
    if (node.code) {
      el = (
        <code className="rounded bg-cream-2 px-1.5 py-0.5 text-sm text-ink">
          {el}
        </code>
      );
    }
    if (node.bold) el = <strong className="font-bold text-ink">{el}</strong>;
    if (node.italic) el = <em>{el}</em>;
    if (node.underline) el = <u>{el}</u>;
    if (node.strikethrough) el = <s>{el}</s>;
    return <span key={idx}>{el}</span>;
  });
}

function renderMarkdownFallback(text: string) {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, idx) => {
    if (block.startsWith("### ")) {
      return (
        <h3 key={idx} className="mt-8 font-display text-xl font-bold text-ink">
          {block.slice(4)}
        </h3>
      );
    }
    if (block.startsWith("## ")) {
      return (
        <h2
          key={idx}
          className="mt-10 font-display text-2xl font-extrabold text-ink"
        >
          {block.slice(3)}
        </h2>
      );
    }
    const lines = block.split("\n");
    if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
      return (
        <ul key={idx} className="mt-5 list-disc space-y-2 pl-6 text-ink-mid">
          {lines.map((l, i) => (
            <li key={i}>{l.trim().replace(/^[-*]\s+/, "")}</li>
          ))}
        </ul>
      );
    }
    return (
      <p key={idx} className="mt-5 leading-relaxed text-ink-mid">
        {block}
      </p>
    );
  });
}

export default function ArticleBody({
  value,
}: {
  value: StrapiBlock[] | string;
}) {
  if (typeof value === "string") {
    return <>{renderMarkdownFallback(value)}</>;
  }

  return (
    <>
      {value.map((block, idx) => {
        if (block.type === "heading") {
          const inline = renderInline(block.children as StrapiInlineNode[]);
          if ((block.level ?? 2) <= 2) {
            return (
              <h2
                key={idx}
                className="mt-10 font-display text-2xl font-extrabold text-ink"
              >
                {inline}
              </h2>
            );
          }
          return (
            <h3 key={idx} className="mt-8 font-display text-xl font-bold text-ink">
              {inline}
            </h3>
          );
        }

        if (block.type === "quote") {
          return (
            <blockquote
              key={idx}
              className="mt-6 border-l-4 border-brand-orange pl-5 italic text-ink-mid"
            >
              {renderInline(block.children as StrapiInlineNode[])}
            </blockquote>
          );
        }

        if (block.type === "list") {
          const items = (block.children ?? []) as StrapiListItemNode[];
          if (block.format === "ordered") {
            return (
              <ol
                key={idx}
                className="mt-5 list-decimal space-y-2 pl-6 text-ink-mid"
              >
                {items.map((item, i) => (
                  <li key={i}>{renderInline(item.children)}</li>
                ))}
              </ol>
            );
          }
          return (
            <ul key={idx} className="mt-5 list-disc space-y-2 pl-6 text-ink-mid">
              {items.map((item, i) => (
                <li key={i}>{renderInline(item.children)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === "image" && block.image?.url) {
          const src = resolveMediaUrl(block.image.url);
          if (!src) return null;
          const alt = block.image.alternativeText ?? "";
          return (
            <figure key={idx} className="mt-8">
              <Image
                src={src}
                alt={alt}
                width={block.image.width ?? 1200}
                height={block.image.height ?? 800}
                sizes="(min-width: 768px) 720px, 100vw"
                className="h-auto w-full rounded-brand"
              />
              {(block.image.caption || alt) && (
                <figcaption className="mt-2 text-center text-xs text-ink-muted">
                  {block.image.caption ?? alt}
                </figcaption>
              )}
            </figure>
          );
        }

        return (
          <p key={idx} className="mt-5 leading-relaxed text-ink-mid">
            {renderInline(block.children as StrapiInlineNode[])}
          </p>
        );
      })}
    </>
  );
}

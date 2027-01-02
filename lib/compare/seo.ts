import type { Metadata } from "next";
import { buildPageMetadata, getBaseUrl } from "@/lib/seo";
import { COMPARE_CHECKED_AT, type Comparison } from "./data";
import { makerImage } from "./images";

export const absoluteUrl = (src: string) => (src.startsWith("/") ? `${getBaseUrl()}${src}` : src);

export function compareImages(c: Comparison): string[] {
  return c.ids.map(makerImage).filter((x): x is string => !!x).map(absoluteUrl);
}

export function compareMetadata(opts: { title: string; description: string; path: string; image?: string; article?: boolean }): Metadata {
  const meta = buildPageMetadata(opts);
  const images = [opts.image ?? absoluteUrl("/opengraph-image")];
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      images,
      ...(opts.article ? { type: "article" as const, publishedTime: COMPARE_CHECKED_AT, modifiedTime: COMPARE_CHECKED_AT } : {}),
    },
    twitter: { ...meta.twitter, card: opts.image ? "summary" : "summary_large_image", images },
  };
}

export const jsonLdHtml = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

const TOPICS: { re: RegExp; slug: string }[] = [
  { re: /세탁기|세탁조|통세척/, slug: "washer-cleaner" },
  { re: /배수구|배수관|하수구/, slug: "drain-cleaner" },
  { re: /스티커|접착제 잔/, slug: "3m-pic10-vs-okong-sticker" },
  { re: /곰팡이/, slug: "mold-remover" },
];

/** 글 주제에 맞는 비교. 안전 경고 글과 제품을 쓸 수 없는 벽지 글은 뺀다. */
export function comparisonsForBlog(all: Comparison[], post: { slug: string; title: string }): Comparison[] {
  if (/섞으면|응급실|벽지/.test(post.title)) return [];
  const linked = all.filter((c) => c.blogSlugs.includes(post.slug));
  if (linked.length) return linked;
  const topic = TOPICS.find((t) => t.re.test(post.title));
  return topic ? all.filter((c) => c.slug === topic.slug) : [];
}

const BY_CONTAMINANT: Record<string, string[]> = {
  mold: ["mold-remover", "yuhanrox-vs-homestar-mold"],
  odor: ["drain-cleaner"],
  adhesive: ["3m-pic10-vs-okong-sticker"],
};

export function comparisonsForContaminant(all: Comparison[], id: string): Comparison[] {
  return all.filter((c) => BY_CONTAMINANT[id]?.includes(c.slug));
}

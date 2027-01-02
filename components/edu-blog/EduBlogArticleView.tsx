import Link from "next/link";
import { Children, isValidElement, type ReactNode } from "react";
import type { Components } from "react-markdown";
import ReactMarkdown, { type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import { BookOpen } from "lucide-react";
import AffiliateDisclosure from "@/components/affiliate/AffiliateDisclosure";
import { EduBlogPickSlot, EduBlogSupplies, type BlogSupply } from "@/components/edu-blog/EduBlogAffiliate";
import { splitBodyForPick, type BlogPick } from "@/lib/affiliate/blog-picks";
import EduBlogMidLink from "@/components/edu-blog/EduBlogMidLink";
import { findMidLinkOffset, type MidLink } from "@/lib/edu-blog/mid-link";
import EduBlogNextRelated from "@/components/edu-blog/EduBlogNextRelated";
import EduBlogContinueLinks from "@/components/edu-blog/EduBlogContinueLinks";
import EduBlogProducts from "@/components/edu-blog/EduBlogProducts";
import EduBlogStickyNext from "@/components/edu-blog/EduBlogStickyNext";
import EduBlogCiteSummary from "@/components/edu-blog/EduBlogCiteSummary";
import type { BlogContinueLink } from "@/lib/edu-blog/blog-continue";
import { hasCoupangPartnersSales } from "@/lib/affiliate/coupang-disclosure";
import { eduIntentLabel } from "@/lib/edu-blog/constants";
import { parseEduBlogCiteOutline } from "@/lib/edu-blog/cite-outline";
import { parseEduAlign, type EduImageAlign } from "@/lib/edu-blog/body-images";
import type { EduBlogPost } from "@/lib/edu-blog/queries";
import type { KnowledgeProduct } from "@/lib/knowledge-hub/cleaning-knowledge/types";

type Props = {
  post: EduBlogPost;
  nextPost: EduBlogPost | null;
  relatedPosts: EduBlogPost[];
  products: KnowledgeProduct[];
  continueLinks?: BlogContinueLink[];
  pick?: BlogPick | null;
  supplies?: BlogSupply[];
  midLink?: MidLink | null;
  hubHref?: string;
  hubLabel?: string;
  postPath?: (slug: string) => string;
  category?: { name: string; href: string } | null;
};

function figureClass(align: EduImageAlign): string {
  if (align === "left") {
    return "edu-blog-figure my-5 sm:float-left sm:mr-5 sm:mb-3 sm:max-w-[46%]";
  }
  if (align === "right") {
    return "edu-blog-figure my-5 sm:float-right sm:ml-5 sm:mb-3 sm:max-w-[46%]";
  }
  if (align === "full") {
    return "edu-blog-figure my-6 w-full max-w-none";
  }
  return "edu-blog-figure mx-auto my-6 w-full max-w-xl";
}

function isEduImageWrap(node: ReactNode): boolean {
  if (!isValidElement(node)) return false;
  return (node.props as { "data-edu-img"?: string })["data-edu-img"] === "1";
}

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h2 className="mt-10 scroll-mt-24 border-b border-slate-100 pb-3 text-2xl font-black tracking-tight text-slate-950 first:mt-0 sm:text-3xl">
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h2 className="mt-10 scroll-mt-24 border-b border-slate-100 pb-3 text-2xl font-black tracking-tight text-slate-950 first:mt-0 sm:text-3xl">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-8 scroll-mt-24 text-xl font-black tracking-tight text-slate-900 first:mt-0">
      {children}
    </h3>
  ),
  p: ({ children }) => {
    const kids = Children.toArray(children).filter(
      (c) => !(typeof c === "string" && !c.trim())
    );
    // 이미지만 있는 문단은 <p>로 감싸지 않음
    if (kids.length > 0 && kids.every(isEduImageWrap)) {
      return <>{kids}</>;
    }
    return (
      <p className="mt-4 clear-none text-base leading-8 text-slate-700 first:mt-0">{children}</p>
    );
  },
  img: ({ src, alt, title }) => {
    if (!src) return null;
    const align = parseEduAlign(title);
    // figure 금지: markdown이 p로 감쌀 때 하이드레이션 오류 발생
    // span은 p 안에서도 유효한 HTML
    return (
      <span data-edu-img="1" className={`block ${figureClass(align)}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt || ""}
          loading="lazy"
          decoding="async"
          className="h-auto w-full rounded-2xl border border-slate-100 object-cover shadow-sm"
        />
        {alt ? (
          <span className="mt-2 block text-center text-xs font-medium text-slate-500">{alt}</span>
        ) : null}
      </span>
    );
  },
  ul: ({ children }) => (
    <ul className="mt-4 space-y-2.5 [&_li]:rounded-2xl [&_li]:border [&_li]:border-slate-100 [&_li]:bg-slate-50/90 [&_li]:px-4 [&_li]:py-3">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mt-4 list-decimal space-y-3 pl-6 marker:font-black marker:text-[#3182f6] [&_li]:pl-1">
      {children}
    </ol>
  ),
  li: ({ children }) => (
    <li className="text-base leading-7 text-slate-700">{children}</li>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-6 rounded-2xl border border-[#e5e8eb] bg-[#f2f4f6] px-5 py-4 text-base font-medium leading-8 text-[#191f28] [&_p]:mt-0">
      {children}
    </blockquote>
  ),
  strong: ({ children }) => (
    <strong className="font-extrabold text-slate-950">{children}</strong>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      className="font-bold text-[#3182f6] underline decoration-[#3182f6]/30 underline-offset-2 hover:text-[#1b64da]"
    >
      {children}
    </a>
  ),
  hr: () => <hr className="my-10 clear-both border-slate-200" />,
};

// "20~50g" 같은 범위 표기가 취소선으로 바뀌지 않게 한다
const remarkPlugins: Options["remarkPlugins"] = [[remarkGfm, { singleTilde: false }]];

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function EduBlogArticleView({
  post,
  nextPost,
  relatedPosts,
  products,
  continueLinks = [],
  pick = null,
  supplies = [],
  midLink = null,
  hubHref = "/blog",
  hubLabel = "청소지식",
  postPath,
  category,
}: Props) {
  const intent = eduIntentLabel(post.edu_intent);
  const showAffiliate = hasCoupangPartnersSales(products) || !!pick?.coupang || supplies.length > 0;
  const split = pick && post.body ? splitBodyForPick(post.body) : null;
  const citeOutline = parseEduBlogCiteOutline(post.body, post.excerpt);
  const midAt = midLink && post.body ? findMidLinkOffset(post.body, split?.[0].length) : null;
  const renderBody = (text: string, from = 0) => {
    const md = (t: string) => (
      <ReactMarkdown remarkPlugins={remarkPlugins} components={markdownComponents}>
        {t}
      </ReactMarkdown>
    );
    const at = midAt == null ? -1 : midAt - from;
    if (!midLink || at <= 0 || at >= text.length) return md(text);
    return (
      <>
        {md(text.slice(0, at))}
        <EduBlogMidLink link={midLink} />
        <div className="mt-10">{md(text.slice(at))}</div>
      </>
    );
  };

  return (
    <article className="mx-auto max-w-3xl rounded-2xl bg-white p-5 sm:p-8 lg:p-10">
      <header className="border-b border-[#e5e8eb] pb-7">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={hubHref}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#e8f3ff] px-3 py-1 text-xs font-bold text-[#3182f6] transition hover:bg-[#d6e8ff]"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden />
            {hubLabel}
          </Link>
          {category ? (
            <Link
              href={category.href}
              className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800 ring-1 ring-slate-200 transition hover:bg-slate-200"
            >
              {category.name}
            </Link>
          ) : null}
          {intent ? (
            <span className="inline-flex rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800 ring-1 ring-violet-100">
              {intent}
            </span>
          ) : null}
        </div>

        <h1 className="mt-4 text-3xl font-black leading-tight tracking-tight text-slate-950 sm:text-4xl">
          {post.title}
        </h1>

        <time
          dateTime={post.published_at}
          className="mt-3 block text-sm font-medium text-slate-500"
        >
          {formatDate(post.published_at)}
        </time>

        {showAffiliate ? <AffiliateDisclosure variant="banner" className="mt-5" /> : null}

        {post.excerpt ? (
          <p className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4 text-base leading-8 text-slate-700 sm:px-5">
            {post.excerpt}
          </p>
        ) : null}

        <EduBlogCiteSummary outline={citeOutline} />
      </header>

      <EduBlogSupplies items={supplies} />
      {pick ? <EduBlogPickSlot pick={pick} slot="top" hasMid={!!split} /> : null}
      {pick ? null : <EduBlogProducts products={products} />}
      <EduBlogContinueLinks links={continueLinks} />

      <div className="edu-blog-body mt-2 after:clear-both after:block after:content-['']">
        {split && pick ? (
          <>
            {renderBody(split[0])}
            <EduBlogPickSlot pick={pick} slot="mid" hasMid />
            <div className="mt-10">{renderBody(split[1], split[0].length)}</div>
          </>
        ) : post.body ? (
          renderBody(post.body)
        ) : (
          <p className="mt-6 text-slate-500">본문이 없습니다.</p>
        )}
      </div>

      {pick ? <EduBlogProducts products={products} /> : null}

      <EduBlogNextRelated
        nextPost={nextPost}
        relatedPosts={relatedPosts}
        postPath={postPath}
      />

      {(() => {
        if (products[0]) {
          return (
            <EduBlogStickyNext
              targetId="edu-blog-products-heading"
              label="맞는 제품 보기"
              title={products[0].name}
            />
          );
        }
        const target = nextPost ?? relatedPosts[0] ?? null;
        if (!target) return null;
        return <EduBlogStickyNext targetId="edu-blog-next-section" title={target.title} />;
      })()}
    </article>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { CompareLinks } from "@/components/compare/CompareParts";
import { availableComparisons } from "@/lib/compare/load";
import { comparisonsForBlog } from "@/lib/compare/seo";
import { notFound } from "next/navigation";
import EduBlogArticleView from "@/components/edu-blog/EduBlogArticleView";
import { pickRelated, type MidLink } from "@/lib/edu-blog/mid-link";
import {
  getPublishedEduBlogBySlug,
  getPublishedEduBlogsBySlugs,
  listPublishedEduBlogPosts,
} from "@/lib/edu-blog/queries";
import { resolveBlogContinue } from "@/lib/edu-blog/blog-continue";
import { eduBlogPath } from "@/lib/edu-blog/constants";
import {
  buildEduBlogJsonLd,
  parseEduBlogCiteOutline,
} from "@/lib/edu-blog/cite-outline";
import {
  isEduBlogDuplicateSlug,
  resolveEduBlogCanonicalSlug,
} from "@/lib/edu-blog/duplicate-canonical";
import { listMergedProducts } from "@/lib/knowledge-hub/product-catalog";
import {
  applySalesToProduct,
  getProductSalesMap,
} from "@/lib/knowledge-hub/product-sales";
import { buildBlogPick, findBlogPickCandidates } from "@/lib/affiliate/blog-picks";
import { pickSupplySlots } from "@/lib/affiliate/supply-slots";
import { buildPageMetadata, getBaseUrl } from "@/lib/seo";

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const posts = await listPublishedEduBlogPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedEduBlogBySlug(slug);
  if (!post) return { title: "글" };
  const canonicalSlug = resolveEduBlogCanonicalSlug(post.slug);
  const meta = buildPageMetadata({
    title: post.title,
    description: post.excerpt ?? `${post.title} — 청소지식`,
    path: eduBlogPath(canonicalSlug),
  });
  if (isEduBlogDuplicateSlug(post.slug)) {
    return { ...meta, robots: { index: false, follow: true } };
  }
  return meta;
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedEduBlogBySlug(slug);
  if (!post) notFound();

  const linkSlugs = [
    ...(post.next_slug ? [post.next_slug] : []),
    ...post.related_slugs.filter((s) => s && s !== post.next_slug && s !== post.slug),
  ];
  const linkedPosts = await getPublishedEduBlogsBySlugs(linkSlugs);
  const bySlug = new Map(linkedPosts.map((p) => [p.slug, p]));
  const nextPost = post.next_slug ? bySlug.get(post.next_slug) ?? null : null;
  const relatedPosts = post.related_slugs
    .filter((s) => s && s !== post.next_slug && s !== post.slug)
    .map((s) => bySlug.get(s))
    .filter((p): p is NonNullable<typeof p> => p != null);

  const [allProducts, salesMap] = await Promise.all([
    listMergedProducts(),
    getProductSalesMap(),
  ]);
  const withSales = allProducts.map((p) => applySalesToProduct(p, salesMap));
  const { candidates } = findBlogPickCandidates(post.title, withSales, post.product_ids);
  const pick = buildBlogPick(post.title, withSales, post.product_ids);
  const supplies = pickSupplySlots(post.title, post.body ?? "", (id) => !!salesMap[id]);
  const continued = resolveBlogContinue({
    title: post.title,
    body: post.body,
    storedIds: post.product_ids,
    products: withSales,
    purchasable: candidates,
  });
  const products = continued.products;
  // E1 실험용 본문 중간 링크. 추천 카드가 이미 있으면 다음 글을, 없으면 아래에 묻힌 제품을 보여 준다.
  let midLink: MidLink | null = null;
  const product = products[0];
  if (pick && product) {
    midLink = { href: `/products/${product.id}`, label: "사용법 자세히 보기", title: product.name };
  } else {
    let target = nextPost ?? relatedPosts[0] ?? null;
    if (!target) {
      const others = (await listPublishedEduBlogPosts().catch(() => [])).filter(
        (p) => p.slug !== post.slug && !isEduBlogDuplicateSlug(p.slug),
      );
      const same = others.filter((p) => post.edu_category_id && p.edu_category_id === post.edu_category_id);
      target = pickRelated(post.title, same) ?? pickRelated(post.title, others) ?? same[0] ?? null;
    }
    if (target) midLink = { href: eduBlogPath(target.slug), label: "함께 읽으면 좋은 글", title: target.title };
    else if (continued.links[0]) {
      const l = continued.links[0];
      midLink = { href: l.href, label: l.hint || "이어서 보기", title: l.label };
    }
  }
  const comparisons = comparisonsForBlog(availableComparisons(allProducts), post);
  const canonicalSlug = resolveEduBlogCanonicalSlug(post.slug);
  const jsonLd = buildEduBlogJsonLd({
    title: post.title,
    description: post.excerpt ?? `${post.title} — 청소지식`,
    url: `${getBaseUrl()}${eduBlogPath(canonicalSlug)}`,
    publishedAt: post.published_at,
    updatedAt: post.updated_at,
    outline: parseEduBlogCiteOutline(post.body, post.excerpt),
  });

  return (
    <main className="min-h-screen bg-[#f2f4f6]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="page-shell py-6 sm:py-10">
        <nav className="mb-6 text-[13px] font-medium text-[#8b95a1]">
          <Link href="/" className="hover:text-[#191f28]">
            홈
          </Link>
          <span className="mx-2">/</span>
          <Link href="/blog" className="hover:text-[#191f28]">
            블로그
          </Link>
          <span className="mx-2">/</span>
          <span className="line-clamp-1 text-slate-800">{post.title}</span>
        </nav>

        <EduBlogArticleView
          post={post}
          nextPost={nextPost}
          relatedPosts={relatedPosts}
          products={products}
          continueLinks={continued.links}
          pick={pick}
          supplies={supplies}
          midLink={midLink}
        />
        {comparisons.length ? (
          <section className="mx-auto mt-8 max-w-3xl">
            <h2 className="mb-3 text-[18px] font-extrabold text-[#191f28]">관련 제품 비교</h2>
            <CompareLinks items={comparisons} />
          </section>
        ) : null}
      </div>
    </main>
  );
}

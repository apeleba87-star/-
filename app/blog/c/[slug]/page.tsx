import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import EduBlogPostCards from "@/components/edu-blog/EduBlogPostCards";
import {
  getPublishedEduBlogCategoryBySlug,
  listPublishedEduBlogCategories,
} from "@/lib/edu-blog/categories";
import {
  EDU_BLOG_KNOWLEDGE_LABEL,
  EDU_BLOG_NAV_LABEL,
  eduBlogCategoryPath,
} from "@/lib/edu-blog/constants";
import { listPublishedEduBlogPostsByCategory } from "@/lib/edu-blog/queries";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 3600;

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const categories = await listPublishedEduBlogCategories();
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getPublishedEduBlogCategoryBySlug(slug);
  if (!category) return { title: EDU_BLOG_KNOWLEDGE_LABEL };
  return buildPageMetadata({
    title: `${category.name} | ${EDU_BLOG_NAV_LABEL}`,
    description:
      category.description ??
      `${category.name} 실무 글을 읽고 같은 과정의 다음 편으로 이어집니다.`,
    path: eduBlogCategoryPath(category.slug),
  });
}

export default async function EduBlogCategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await getPublishedEduBlogCategoryBySlug(slug);
  if (!category) notFound();

  const posts = await listPublishedEduBlogPostsByCategory(category.id, { limit: 100 });
  const categoryLabelById = new Map([[category.id, category.name]]);

  return (
    <main className="min-h-screen bg-[#f2f4f6]">
      <div className="page-shell py-6 sm:py-10">
        <nav className="mb-6 text-[13px] font-medium text-[#8b95a1]">
          <Link href="/" className="hover:text-[#191f28]">
            홈
          </Link>
          <span className="mx-2">/</span>
          <Link href="/blog" className="hover:text-[#191f28]">
            {EDU_BLOG_KNOWLEDGE_LABEL}
          </Link>
          <span className="mx-2">/</span>
          <span className="text-[#191f28]">{category.name}</span>
        </nav>

        <header className="mb-2">
          <h1 className="text-[1.75rem] font-extrabold tracking-tight text-[#191f28] sm:text-4xl">
            {category.name}
          </h1>
          {category.description ? (
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#8b95a1]">
              {category.description}
            </p>
          ) : null}
          <p className="mt-2 text-[13px] font-bold text-[#4e5968]">{posts.length}개 글</p>
        </header>

        {posts.length === 0 ? (
          <p className="mt-10 text-center text-slate-500">이 칸에 발행된 글이 아직 없습니다.</p>
        ) : (
          <EduBlogPostCards posts={posts} categoryLabelById={categoryLabelById} />
        )}
      </div>
    </main>
  );
}

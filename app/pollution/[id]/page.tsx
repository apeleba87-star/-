import Link from "next/link";
import { notFound } from "next/navigation";
import ExploreNextList from "@/components/knowledge-hub/ExploreNextList";
import KnowledgeDbPageView from "@/components/knowledge-hub/KnowledgeDbPageView";
import {
  getContaminantById,
  getCleaningKnowledgeDb,
  listContaminants,
} from "@/lib/knowledge-hub/cleaning-knowledge/get-knowledge";
import { CONTAMINANT_TYPE_KO } from "@/lib/knowledge-hub/korean-labels";
import { generateContaminantPageBody } from "@/lib/knowledge-hub/generate-from-db";
import { listPublishedEquipment } from "@/lib/knowledge-hub/equipment/catalog";
import { listMergedProducts } from "@/lib/knowledge-hub/product-catalog";
import {
  getSolutionPath,
  listSolutionsByContaminant,
} from "@/lib/knowledge-hub/solutions/get-solutions";
import { listPublishedQuestions } from "@/lib/questions/queries";
import { questionNewPath, questionPath } from "@/lib/questions/constants";
import { buildPageMetadata } from "@/lib/seo";
import { CompareLinks } from "@/components/compare/CompareParts";
import { availableComparisons } from "@/lib/compare/load";
import { comparisonsForContaminant } from "@/lib/compare/seo";

export const revalidate = 86400;

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateStaticParams() {
  return listContaminants().map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  const contaminant = getContaminantById(id);
  if (!contaminant) return { title: "오염" };
  return buildPageMetadata({
    title: `${contaminant.name} — 쓸 제품·장비 | 클린아이덱스`,
    description: `${contaminant.name}에 쓰는 세정 제품·장비와 제거 요령.`,
    path: `/pollution/${id}`,
  });
}

export default async function PollutionDetailPage({ params }: Props) {
  const { id } = await params;
  const contaminant = getContaminantById(id);
  const body = generateContaminantPageBody(id);
  if (!contaminant || !body) notFound();

  const typeLabel = CONTAMINANT_TYPE_KO[contaminant.type] ?? contaminant.type;
  const solutions = listSolutionsByContaminant(id);
  const db = getCleaningKnowledgeDb();

  const recipeProductIds = new Set(
    db.recipes.filter((r) => r.contaminantId === id).map((r) => r.productId),
  );

  const [mergedProducts, equipment, questionsResult] = await Promise.all([
    listMergedProducts().catch(() => []),
    listPublishedEquipment().catch(() => []),
    listPublishedQuestions({ contaminantId: id, page: 1 }).catch(() => ({
      items: [],
      total: 0,
    })),
  ]);

  const products = mergedProducts
    .filter(
      (p) =>
        p.status !== "draft" &&
        ((p.contaminantIds ?? []).includes(id) || recipeProductIds.has(p.id)),
    )
    .slice(0, 8);

  const relatedEquipment = equipment
    .filter((e) => (e.contaminantIds ?? []).includes(id))
    .slice(0, 6);

  const questionItems = questionsResult.items.slice(0, 3);
  const comparisons = comparisonsForContaminant(availableComparisons(mergedProducts), id);

  return (
    <main className="min-h-screen bg-[#f2f4f6]">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-10">
        <p className="text-[13px] font-semibold text-[#8b95a1]">
          <Link href="/pollution" className="hover:text-[#191f28]">
            오염
          </Link>
          {" · "}
          {typeLabel}
        </p>
        <h1 className="mt-2 text-[1.75rem] font-extrabold tracking-tight text-[#191f28] sm:text-4xl">
          {contaminant.name}
        </h1>
        <p className="mt-2 text-[15px] text-[#8b95a1]">
          쓸 제품·장비부터 고르세요. 설명은 그다음입니다.
        </p>

        <div className="mt-6 space-y-4">
          <ExploreNextList
            heading="이 오염에 쓸 제품"
            items={
              products.length
                ? products.map((p) => ({
                    href: `/products/${p.id}`,
                    title: p.name,
                    description:
                      [p.brand, p.phApprox].filter(Boolean).join(" · ") ||
                      p.summary?.slice(0, 60),
                    badge: "제품",
                  }))
                : [
                    {
                      href: "/products",
                      title: "제품 DB에서 찾기",
                      description: "연결된 제품이 아직 없습니다",
                      badge: "제품",
                    },
                  ]
            }
          />

          <ExploreNextList
            heading="이 오염에 쓸 장비"
            items={
              relatedEquipment.length
                ? relatedEquipment.map((e) => ({
                    href: `/equipment/${e.id}`,
                    title: e.name,
                    description: e.summary?.slice(0, 60) || "장비",
                    badge: "장비",
                  }))
                : [
                    {
                      href: "/equipment",
                      title: "장비 DB에서 찾기",
                      description: "연결된 장비가 아직 없습니다",
                      badge: "장비",
                    },
                  ]
            }
          />

          <ExploreNextList
            heading="글 · 질문"
            items={[
              ...(questionItems.length
                ? questionItems.map((q) => ({
                    href: questionPath(q.id, q.slug),
                    title: q.title,
                    description: "이 오염 관련 질문",
                    badge: "질문",
                  }))
                : [
                    {
                      href: questionNewPath(),
                      title: "현장 질문하기",
                      description: "이 오염으로 막히면",
                      badge: "질문",
                    },
                  ]),
              {
                href: "/blog",
                title: "블로그에서 더 보기",
                description: "제품·오염이 달린 실무 글",
                badge: "글",
              },
            ]}
          />
        </div>

        {solutions.length ? (
          <section className="mt-6 overflow-hidden rounded-2xl bg-white">
            <h2 className="border-b border-[#e5e8eb] px-4 py-3 text-[15px] font-extrabold text-[#191f28]">
              장소·부위별 가이드
            </h2>
            <ul className="divide-y divide-[#e5e8eb]">
              {solutions.map((s) => (
                <li key={s.id}>
                  <Link
                    href={getSolutionPath(s)}
                    className="block px-4 py-3.5 text-[15px] font-bold text-[#191f28] hover:bg-[#f9fafb]"
                  >
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="mt-6 text-center text-[13px] text-[#8b95a1]">
          제품으로 안 되면{" "}
          <Link
            href={`/questions/new`}
            className="font-semibold text-[#3182f6] hover:underline"
          >
            질문
          </Link>
          {" · "}
          <Link
            href={`/contact?topic=field&pollution=${encodeURIComponent(id)}`}
            className="font-semibold text-[#3182f6] hover:underline"
          >
            현장 특수 문의
          </Link>
        </p>

        <div className="mt-8 rounded-2xl bg-white p-1 sm:p-2">
          <p className="px-4 pt-4 text-[13px] font-bold text-[#8b95a1]">자세히</p>
          <KnowledgeDbPageView
            h1={contaminant.name}
            badge={`오염 · ${typeLabel}`}
            summary={body.summary}
            body={body}
            breadcrumb={[{ href: "/pollution", label: "오염" }]}
            hideChrome
          />
        </div>
        {comparisons.length ? (
          <section className="mt-8">
            <h2 className="mb-3 text-[18px] font-extrabold text-[#191f28]">관련 제품 비교</h2>
            <CompareLinks items={comparisons} />
          </section>
        ) : null}
      </div>
    </main>
  );
}

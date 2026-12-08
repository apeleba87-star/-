import Link from "next/link";
import SolutionsCatalog from "@/components/knowledge-hub/SolutionsCatalog";
import { listContaminants } from "@/lib/knowledge-hub/cleaning-knowledge/get-knowledge";
import { CONTAMINANT_TYPE_KO } from "@/lib/knowledge-hub/korean-labels";
import {
  listSolutionCardData,
  SOLUTIONS_FINDER_SUBTITLE,
} from "@/lib/knowledge-hub/solutions/get-solutions";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 86400;

export const metadata = buildPageMetadata({
  title: "오염으로 찾기 — 장소·부위 검색어 | 클린아이덱스",
  description:
    "가정집·상가·식당·카페·미용실·사무실·병원·헬스장·학원 등 장소·부위로 세분화된 오염 제거 가이드.",
  path: "/pollution",
});

export default function PollutionHubPage() {
  const solutionPages = listSolutionCardData();
  const contaminants = listContaminants();

  return (
    <main className="min-h-screen bg-[#f2f4f6]">
      <div className="page-shell py-8 sm:py-10">
        <div className="mx-auto max-w-2xl">
          <SolutionsCatalog
            pages={solutionPages}
            title="오염으로 찾기"
            subtitle={SOLUTIONS_FINDER_SUBTITLE}
          />

          <details className="mt-14 border-t border-[#e5e8eb] pt-8">
            <summary className="cursor-pointer list-none text-[15px] font-bold text-[#4e5968] marker:content-none hover:text-[#191f28] [&::-webkit-details-marker]:hidden">
              오염 마스터만 보기
              <span className="ml-1 text-[#b0b8c1]">▾</span>
            </summary>
            <ul id="masters" className="mt-4 overflow-hidden rounded-2xl bg-white sm:grid sm:grid-cols-2 sm:gap-0">
              {contaminants.map((c, i) => (
                <li
                  key={c.id}
                  className={i < contaminants.length - 1 ? "border-b border-[#e5e8eb] sm:border-b-0 sm:odd:border-r" : ""}
                >
                  <Link
                    href={`/pollution/${c.id}`}
                    className="block px-4 py-3.5 transition hover:bg-[#f9fafb]"
                  >
                    <span className="text-[11px] font-bold text-[#3182f6]">
                      {CONTAMINANT_TYPE_KO[c.type] ?? c.type}
                    </span>
                    <span className="mt-0.5 block text-[15px] font-bold text-[#191f28]">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </main>
  );
}

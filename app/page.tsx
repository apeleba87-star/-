import KnowledgeHubHome from "@/components/knowledge-hub/KnowledgeHubHome";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = buildPageMetadata({
  title: "클린아이덱스 — 이 오염에 무슨 약 쓰지?",
  description:
    "현장 실무자용 세정 약품·장비 인덱스. 오염으로 찾거나 제품·장비명으로 찾으세요.",
  path: "/",
});

export default function HomePage() {
  return <KnowledgeHubHome />;
}

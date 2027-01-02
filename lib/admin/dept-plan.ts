/** 부서 실행계획 목록. 각 부장이 나중에 하기로 한 일을 여기에 적고, 끝나면 status를 done으로 바꾼다. */

import type { DeptId } from "@/lib/admin/dept-command";
import type { DeptPlan } from "@/lib/admin/dept-plan-core";

const POSTHOG = { href: "https://us.posthog.com/project/863831", label: "PostHog 열기" };
const GROWTH = { href: "/admin/growth", label: "주간 성장 성과" };
const LOOP = "1/2 성장 개선 회의";
const COMPARE = "1/2 제품 비교 기획";

export const WEEKLY_ROUTINES: { dept: DeptId; title: string; detail: string }[] = [
  { dept: "growth", title: "방문자 행동 주간 관측", detail: "최근 7일을 28일 기준선과 비교하고, 녹화와 히트맵을 본 뒤 부족한 점을 기록합니다." },
  { dept: "experiment", title: "관측 기록으로 실험 검토", detail: "성장부 기록을 보고 새 실험을 설계하거나 진행 중인 실험의 표본을 확인합니다." },
  { dept: "dev", title: "부서 요청 구현", detail: "두 부서의 요청을 구현하고 서버 최적화, 속도, 보안을 점검해 보고합니다." },
];

export const DEPT_PLANS: DeptPlan[] = [
  {
    id: "check-tracking", dept: "dev", due: "2027-01-03", status: "todo",
    title: "실험 배정과 측정 수집 확인",
    detail: "운영 사이트에서 방문자가 두 그룹으로 나뉘고 내부 이동, 스크롤 기록이 들어오는지 확인합니다.",
    goal: "PostHog에서 그룹별 집계가 나와야 합니다.", source: LOOP, link: POSTHOG,
  },
  {
    id: "check-guides-live", dept: "dev", due: "2027-01-03", status: "todo",
    title: "수정한 가이드 4건 노출 확인",
    detail: "캐시가 갱신된 뒤 운영 화면에 새 내용이 보이는지 확인합니다.",
    source: LOOP, link: { href: "/solutions/home/windows/window/lime-deposit", label: "유리창 물때 가이드" },
  },
  {
    id: "google-reindex", dept: "growth", due: "2027-01-04", estimated: true, status: "todo",
    title: "구글 재수집과 비교 페이지 색인 확인",
    detail: "사이트맵 재제출 뒤 발견 URL 수가 줄었는지, 비교 페이지가 수집됐는지 봅니다.",
    source: "12/31 배포 회의", link: GROWTH,
  },
  {
    id: "blog-mismatch", dept: "growth", due: "2027-01-06", estimated: true, status: "todo",
    title: "블로그와 맞지 않는 추천 제품 점검",
    detail: "벽지 곰팡이 글에 연마 세정제 크림 레몬이 추천됩니다. 다른 글에도 같은 문제가 있는지 봅니다.",
    source: LOOP, link: { href: "/blog/guide-e68fb511", label: "벽지 곰팡이 글" },
  },
  {
    id: "home-recording", dept: "growth", due: "2027-01-09", estimated: true, status: "todo",
    title: "홈 참여율이 낮은 원인 확인",
    detail: "국내 PC 직접 방문 131회 중 8회만 참여했습니다. 녹화로 자동 접속인지 확인합니다.",
    source: LOOP, link: POSTHOG,
  },
  {
    id: "first-week-behavior", dept: "growth", due: "2027-01-09", status: "todo",
    title: "첫 주 이동·스크롤 기록 분석",
    detail: "어느 영역의 링크로 다음 화면에 가는지, 어디서 읽기를 멈추는지 정리합니다.",
    source: LOOP, link: POSTHOG,
  },
  {
    id: "more-guides", dept: "growth", due: "2027-01-16", estimated: true, status: "todo",
    title: "나머지 가정용 가이드 검토",
    detail: "방문이 많은 가이드부터 세제 선택과 희석비가 제품 자료와 맞는지 봅니다.",
    source: "1/2 공유 기능 제안", link: { href: "/admin/solutions", label: "검색어 솔루션" },
  },
  {
    id: "e3-judge", dept: "experiment", due: "2027-01-30", status: "doing",
    title: "피비원 페이지 개선 결과 판정",
    detail: "사용법과 표기를 고친 뒤 4주간의 참여율을 이전 45.5%와 비교합니다.",
    goal: "참여율 60% 이상", source: LOOP, link: { href: "/products/pb-1", label: "피비원 페이지" },
  },
  {
    id: "e0-check", dept: "experiment", due: "2027-01-30", estimated: true, status: "doing",
    title: "구매 버튼 실험 중간 점검",
    detail: "추천 위치, 버튼 문구, 모바일 구매 바의 클릭을 봅니다. 클릭이 주 2회 수준이라 표본이 모자라면 보류합니다.",
    source: "1/2 제휴 수익 개선", link: GROWTH,
  },
  {
    id: "compare-judge", dept: "experiment", due: "2027-02-06", status: "doing",
    title: "제품 비교 페이지 확대 여부 결정",
    detail: "공개 4~6주 뒤 검색 노출, 클릭, 구매 클릭률을 기존 블로그 글과 비교합니다.",
    source: COMPARE, link: { href: "/compare", label: "비교 페이지" },
  },
  {
    id: "e1-judge", dept: "experiment", due: "2027-02-27", estimated: true, status: "doing",
    title: "블로그 본문 중간 링크 실험 판정",
    detail: "본문 중간 링크가 다음 화면 이동을 늘리는지 봅니다. 날짜는 방문량으로 잡은 예상일입니다.",
    goal: "그룹당 200회 이상, 내부 이동 비율 +5%p", source: LOOP, link: POSTHOG,
  },
  {
    id: "e2-judge", dept: "experiment", due: "2027-03-06", estimated: true, status: "doing",
    title: "가이드 첫 화면 실험 판정",
    detail: "세제와 방법을 먼저 보여 주면 이탈이 주는지 봅니다. 날짜는 방문량으로 잡은 예상일입니다.",
    goal: "그룹당 200회 이상, 참여율 +8%p", source: LOOP, link: POSTHOG,
  },
  {
    id: "share", dept: "growth", status: "waiting",
    title: "공유 버튼 추가",
    detail: "제품, 비교, 블로그에 공유 버튼을 달고 4주 뒤 공유 수와 유입을 봅니다.",
    goal: "대표 승인 필요", source: "1/2 공유 기능 제안",
  },
  {
    id: "compare-price", dept: "experiment", status: "waiting",
    title: "비교 페이지 가격 공개 결정",
    detail: "쿠팡 파트너스 가격 표기 정책을 확인하고 공개 여부를 정합니다.",
    goal: "대표 결정과 최신 가격 필요", source: COMPARE, link: { href: "/admin/product-prices", label: "용량별 판매가" },
  },
  {
    id: "compare-2", dept: "dev", status: "todo",
    title: "비교 2단계: 계산기, 가정용·업소용 비교, 준비물 묶음",
    detail: "희석·비용 계산기, 가정용과 업소용 비교, 상황별 준비물 묶음을 만듭니다.",
    goal: "비용 표시는 가격 공개 결정이 먼저 필요", source: COMPARE,
  },
  {
    id: "compare-groups", dept: "experiment", status: "todo",
    title: "2차 비교 제품군 추가",
    detail: "욕실 물때, 주방 기름때, 희석용 락스 비교를 준비합니다.",
    goal: "비교할 제품 추가 등록 필요", source: COMPARE,
  },
  {
    id: "compare-3", dept: "dev", status: "todo",
    title: "비교 3단계: 같은 성분 제품, 혼합 위험 확인",
    detail: "같은 신고번호 제품 찾기와 두 세제를 섞어도 되는지 확인하는 도구를 만듭니다.",
    goal: "대상 제품 확보와 안전 검수 담당 필요", source: COMPARE,
  },
  {
    id: "coupang-api", dept: "dev", status: "hold",
    title: "쿠팡 API 가격 자동 갱신 검토",
    detail: "API 키가 준비되면 따로 검토합니다.", source: COMPARE,
  },
  {
    id: "hands-on", dept: "experiment", status: "hold",
    title: "직접 실험 콘텐츠",
    detail: "제품을 직접 시험해 보는 콘텐츠입니다.", source: COMPARE,
  },
  {
    id: "done-loop", dept: "dev", due: "2027-01-02", status: "done",
    title: "행동 측정, 피비원 수정, 실험 2건 배포",
    detail: "내부 이동과 스크롤 측정, 피비원 사용법, 블로그·가이드 실험을 배포했습니다.", source: LOOP,
  },
  {
    id: "done-guides", dept: "growth", due: "2027-01-02", status: "done",
    title: "가정용 가이드 4건 수정",
    detail: "유리창 물때, 타일 석회, 천장 니코틴, 샷시 찌든때 가이드를 고쳤습니다.", source: LOOP,
  },
  {
    id: "done-compare", dept: "dev", due: "2027-01-02", status: "done",
    title: "비교 1단계 공개",
    detail: "제품군 비교 3개, 1:1 비교 3개, 제품별 사용 문답을 공개했습니다.", source: COMPARE,
    link: { href: "/compare", label: "비교 페이지" },
  },
  {
    id: "done-posts", dept: "experiment", due: "2027-01-02", status: "done",
    title: "구연산 글 재작성과 결로 글 발행",
    detail: "구연산 총정리를 청소 전용으로 고치고 창문 결로 청소 글을 발행했습니다.", source: "12/31 1월 기획",
  },
];

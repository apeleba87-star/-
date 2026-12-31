/** 대표·부서 총괄 보드 — 회의 지시와 처리 기록 */

export type DeptId = "experiment" | "growth" | "dev";
export type StepNo = 1 | 2 | 3 | 4;

export type DeptWork = {
  status: string;
  core: string;
  now: string;
  step: StepNo;
  order: string;
  handled: string;
  result: string;
  next: string;
};

export type CommandMeeting = {
  id: string;
  short: string;
  date: string;
  title: string;
  ceoOrder: string;
  depts: Record<DeptId, DeptWork>;
};

export const COMMAND_STEPS: { no: StepNo; label: string }[] = [
  { no: 1, label: "지시" },
  { no: 2, label: "처리" },
  { no: 3, label: "결과" },
  { no: 4, label: "다음" },
];

export const COMMAND_DEPTS: {
  id: DeptId;
  name: string;
  head: string;
  accent: string;
}[] = [
  { id: "experiment", name: "실험부", head: "실험부장", accent: "bg-sky-500" },
  { id: "growth", name: "성장부", head: "성장부장", accent: "bg-emerald-500" },
  { id: "dev", name: "개발부", head: "개발총괄", accent: "bg-amber-500" },
];

export const COMMAND_MEETINGS: CommandMeeting[] = [
  {
    id: "m-write",
    short: "오늘 밤",
    date: "12/31 23:05",
    title: "글쓰기 기준 · 잔여 시스템 반영",
    ceoOrder:
      "실험부는 글쓰기 기준을 정한다. 성장부는 판단대로 진행한다. 개발부는 그에 맞춰 반영한다.",
    depts: {
      experiment: {
        status: "발행 대기",
        core: "사용법 글 기준을 확정했다.",
        now: "구연산 총정리를 다시 써야 한다.",
        step: 4,
        order: "글쓰기 기준·글자 수·구성을 보고하라.",
        handled: "운영 글 52편을 재고 기준을 정했다.",
        result: "사용법 글 2,500~4,000자. 의도 하나. 7칸 구성.",
        next: "구연산 총정리를 이 기준으로 다시 쓴다.",
      },
      growth: {
        status: "로컬 반영",
        core: "불필요 공개 화면을 숨겼다.",
        now: "배포 후 숨김과 사이트맵을 다시 본다.",
        step: 4,
        order: "판단한 불필요 시스템을 진행하라.",
        handled: "카테고리·계약·견적 숨김. AI 블로그 메뉴 분리.",
        result: "공개 잔여를 정리했다. 입찰은 유지.",
        next: "배포 후 숨김과 사이트맵을 다시 본다.",
      },
      dev: {
        status: "배포 대기",
        core: "로컬 반영과 화면 확인을 마쳤다.",
        now: "운영에 올릴지 대표 결정이 필요하다.",
        step: 4,
        order: "성장부 판단에 맞춰 구현하라.",
        handled: "숨김·메뉴·사이트맵을 고치고 화면을 확인했다.",
        result: "로컬에서는 반영됐다. 운영은 아직이다.",
        next: "배포 지시가 있으면 운영에 올린다.",
      },
    },
  },
  {
    id: "m-jan",
    short: "1월 기획",
    date: "12/31 23:00",
    title: "1월 기획 · 불필요 시스템 보고",
    ceoOrder:
      "실험부는 1월 기획안을 올린다. 성장부는 필요 없는 내부 시스템을 찾아 보고한다.",
    depts: {
      experiment: {
        status: "기획 제출",
        core: "1월은 의도 분리와 결로 실험으로 간다.",
        now: "글쓰기 기준을 기획안에 붙인다.",
        step: 3,
        order: "27년 1월 진행 기획안을 올려라.",
        handled: "구연산 의도, 결로 글 부재, 연말 글 부재를 확인했다.",
        result: "1월은 의도 분리와 결로 청소 순서 실험.",
        next: "글쓰기 기준을 기획안에 붙인다.",
      },
      growth: {
        status: "보고 완료",
        core: "잔여 시스템 목록을 올렸다.",
        now: "대표가 진행을 지시하면 숨긴다.",
        step: 3,
        order: "필요 없는 내부 시스템을 찾아 보고하라.",
        handled: "운영 주소, 사이트맵, 관리 메뉴, cron을 대조했다.",
        result: "카테고리·계약·견적·베타·AI 메뉴를 불필요로 봄.",
        next: "대표가 진행을 지시하면 숨긴다.",
      },
      dev: {
        status: "대기",
        core: "이번 회의 구현 지시는 없었다.",
        now: "판단이 확정되면 숨김을 구현한다.",
        step: 1,
        order: "이번 회의 구현 지시 없음.",
        handled: "보고용 실측만 지원했다.",
        result: "운영은 이전 배포 상태 유지.",
        next: "판단이 확정되면 숨김을 구현한다.",
      },
    },
  },
  {
    id: "m-deploy",
    short: "배포",
    date: "12/31 배포",
    title: "배포 전 재확인 후 운영 반영",
    ceoOrder:
      "배포 전 수정을 다시 확인하고 고친 뒤 배포한다. 실험·성장은 회의대로 진행한다.",
    depts: {
      experiment: {
        status: "CMS 대기",
        core: "중복 연결은 반영됐고, 구연산 본문은 남았다.",
        now: "편집 로그인 후 청소 전용으로 고친다.",
        step: 4,
        order: "회의대로 진행하고 필요하면 개발에 요청하라.",
        handled: "중복 기준을 정리하고 구연산 의도 문제를 확인했다.",
        result: "중복 연결은 반영. 총정리 본문은 아직.",
        next: "편집 로그인 후 청소 전용으로 고친다.",
      },
      growth: {
        status: "색인 대기",
        core: "사이트맵 재제출과 색인 요청을 넣었다.",
        now: "구글 재수집 결과를 확인한다.",
        step: 4,
        order: "새 기능까지 확인한 뒤 색인·사이트맵을 진행하라.",
        handled: "운영 확인 후 사이트맵 재제출, 두 URL 색인 요청.",
        result: "요청은 접수. 구글 재수집은 아직.",
        next: "발견 URL 수가 줄었는지 확인한다.",
      },
      dev: {
        status: "배포 완료",
        core: "운영 배포를 마쳤다.",
        now: "이후 부서 요청을 이어서 반영한다.",
        step: 3,
        order: "남은 수정을 끝낸 뒤 배포하라.",
        handled: "제목·사이트맵·인용·중복을 맞추고 배포했다.",
        result: "운영 사이트맵 1,231 URL.",
        next: "이후 부서 요청을 이어서 반영한다.",
      },
    },
  },
];

export function commandStepText(work: DeptWork, no: StepNo): string {
  if (no === 1) return work.order;
  if (no === 2) return work.handled;
  if (no === 3) return work.result;
  return work.next;
}

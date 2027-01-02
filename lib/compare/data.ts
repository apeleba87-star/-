/**
 * 비교 페이지와 제품 문답. 제조사·초록누리 자료로 확인한 내용만 사람이 적는다.
 * 값이 null이면 화면에 "확인 안 됨"으로 나온다.
 */

export const COMPARE_CHECKED_AT = "2027-01-02";

export type ChemFamily = "chlorine" | "acid" | "alkaline" | "oxygen" | "ammonia" | "solvent" | "neutral" | "unknown";

export type Verdict = "yes" | "no" | "caution";
export type UsageQa = { q: string; v: Verdict; a: string };

export type CompareProduct = {
  short: string;
  family: ChemFamily;
  /** 비교표 행 키 → 값 */
  facts: Record<string, string | null>;
  /** 비용 계산용 1회 사용량(ml), 키는 비교 페이지 doses와 같다 */
  doseMl?: Record<string, number>;
  good: string;
  limit: string;
};

export type CompareRow = { key: string; label: string };

export type Comparison = {
  slug: string;
  kind: "group" | "vs";
  title: string;
  shortTitle: string;
  description: string;
  /** 맨 위 결론 */
  answer: string;
  picks: { when: string; id: string; why: string }[];
  ids: string[];
  rows: CompareRow[];
  doses?: { key: string; label: string }[];
  note?: string;
  caution: string;
  faq: { q: string; a: string }[];
  blogSlugs: string[];
  /** 1:1 비교가 속한 제품군 */
  parent?: string;
};

/** 첫 화면에 보여 줄 한 줄 요약과 핵심 항목. 나머지는 펼쳐서 본다. */
export const COMPARE_BRIEF: Record<string, { lead: string; keys: string[]; warn?: string }> = {
  "drain-cleaner": { lead: "성분과 1회 사용량은 같습니다. 몇 번 쓸지로 고르세요.", keys: ["dwell"] },
  "pungklin-vs-magic-pungpung": { lead: "성분과 사용량은 같고, 용량이 다릅니다.", keys: ["pack", "dwell"] },
  "mold-remover": { lead: "좁은 곳은 바르고, 넓은 곳은 뿌리세요.", keys: ["dwell"], warn: "네 제품 모두 벽지에는 쓸 수 없습니다." },
  "yuhanrox-vs-homestar-mold": { lead: "같은 락스 성분 스프레이입니다. 쓰는 곳과 시간으로 고르세요.", keys: ["dwell", "pack"] },
  "washer-cleaner": { lead: "쓰는 법은 거의 같습니다. 통돌이는 한 통, 드럼은 약 50ml.", keys: ["top", "drum"], warn: "홈스타는 60℃를 넘는 코스에서 유해가스가 생길 수 있습니다." },
  "3m-pic10-vs-okong-sticker": { lead: "스티커만이면 오공, 여러 자국이면 3M.", keys: ["dwell", "pack"], warn: "3M PIC10은 보호장갑과 보안경을 쓰세요." },
};

const MIX_BLOG = "응급실-가는-락스와-구연산식초를-섞으면-안-되는-이유";

export const COMPARE_PRODUCTS: Record<string, CompareProduct> = {
  "pungklin-drain-cleaner": {
    short: "펑크린",
    family: "chlorine",
    facts: {
      form: "액체",
      target: "음식물, 머리카락",
      dose: "500ml",
      prevent: "주 1회 100ml",
      dwell: "30분 이상 (자료마다 달라 라벨 확인)",
      chem: "수산화나트륨, 차아염소산나트륨",
      pack: "1L",
      avoid: "변기, 기름 막힘, 노후 배수관, 스테인리스 외 금속",
    },
    doseMl: { use: 500 },
    good: "한 통으로 두 번 쓸 수 있고, 막힘 예방용 사용량도 안내되어 있습니다.",
    limit: "변기와 오래된 배수관에는 쓸 수 없습니다.",
  },
  "homestar-magic-pungpung": {
    short: "매직펑펑",
    family: "chlorine",
    facts: {
      form: "액체",
      target: "음식물, 머리카락",
      dose: "500ml",
      prevent: "주 1회 100ml",
      dwell: "약 30분",
      chem: "수산화나트륨, 차아염소산나트륨",
      pack: "2L",
      avoid: "기름 막힘, 스테인리스 외 금속",
    },
    doseMl: { use: 500 },
    good: "2L 한 통으로 네 번 쓸 수 있어 여러 배수구를 주기적으로 관리하기 좋습니다.",
    limit: "한두 번만 쓸 집이라면 남는 양이 많아 보관할 곳이 필요합니다.",
  },
  "pungklin-ultra-gel": {
    short: "펑크린 울트라겔",
    family: "chlorine",
    facts: {
      form: "겔",
      target: "머리카락 등 단백질 뭉치",
      dose: "500ml (한 통 전부)",
      prevent: null,
      dwell: "1시간 이상",
      chem: "수산화나트륨, 차아염소산나트륨",
      pack: "500ml",
      avoid: "변기, 완전히 막힌 배수관, 기름 막힘, 노후 배수관, 스테인리스 외 금속",
    },
    doseMl: { use: 500 },
    good: "한 통이 1회분이라 양을 잴 필요가 없고 남는 제품을 보관하지 않아도 됩니다.",
    limit: "기다리는 시간이 1시간 이상으로 길고, 물이 전혀 내려가지 않는 배수관에는 쓸 수 없습니다.",
  },
  "yuhanrox-mold-remover": {
    short: "유한락스 곰팡이제거제",
    family: "chlorine",
    facts: {
      form: "스프레이",
      target: "욕실 타일, 실리콘, 변기, 싱크대 배수구",
      dwell: "찌든 곰팡이 1~2시간, 실리콘 3~4시간",
      how: "40cm 이상 떨어져 분사",
      chem: "차아염소산나트륨, 수산화나트륨",
      pack: "500ml",
      avoid: "섬유, 벽지, 목재, 금속",
    },
    good: "실리콘에 화장지를 덧대 쓰는 방법까지 부위별 사용법이 나와 있습니다.",
    limit: "찌든 곰팡이는 최소 1시간, 실리콘은 3시간 이상 기다려야 합니다.",
  },
  "homestar-mold-ssak-spray": {
    short: "홈스타 뿌리는 곰팡이 싹",
    family: "chlorine",
    facts: {
      form: "스프레이",
      target: "욕실, 변기, 싱크대 배수구",
      dwell: "30분, 찌든 곰팡이 1~2시간",
      how: "30cm 이상 떨어져 분사",
      chem: "차아염소산나트륨, 수산화나트륨",
      pack: "750ml",
      avoid: "벽지, 나무·금속·섬유 재질 벽",
    },
    good: "기본 대기 시간이 30분이고 한 통 용량이 750ml로 넉넉합니다.",
    limit: "일부 실리콘과 수입 타일은 변색될 수 있어 먼저 시험해야 합니다.",
  },
  "homestar-mold-ssak-gel": {
    short: "홈스타 바르는 곰팡이 싹",
    family: "chlorine",
    facts: {
      form: "튜브형 젤",
      target: "타일 줄눈, 실리콘",
      dwell: "1시간",
      how: "물기를 닦고 직접 바름",
      chem: "차아염소산나트륨, 수산화칼륨",
      pack: "120ml",
      avoid: "벽지, 나무·금속·섬유 재질 벽",
    },
    good: "줄눈과 실리콘처럼 좁은 곳에 필요한 만큼만 바를 수 있습니다.",
    limit: "용량이 120ml라 넓은 벽면 청소에는 맞지 않습니다.",
  },
  "homestar-rox-3x-foam": {
    short: "홈스타 락스와세제 3X",
    family: "chlorine",
    facts: {
      form: "거품 스프레이",
      target: "욕실, 변기, 배수구",
      dwell: "30분, 찌든 곰팡이 1~2시간",
      how: "30cm 이상 떨어져 분사",
      chem: "차아염소산나트륨, 수산화나트륨",
      pack: "900ml 등",
      avoid: "벽지, 나무·금속·섬유 재질 벽",
    },
    good: "곰팡이와 욕실 찌든 때, 냄새를 한 제품으로 관리할 수 있습니다.",
    limit: "오래 두면 변색이나 부식이 생길 수 있어 시간을 지켜야 합니다.",
  },
  "yuhanrox-multiaction-washer": {
    short: "유한락스 세탁조세정제",
    family: "chlorine",
    facts: {
      target: "세탁조 곰팡이 막, 세제 찌꺼기",
      top: "500ml (한 통)",
      drum: "50ml",
      course: "통세척 코스, 없으면 표준 코스",
      cycle: "1~2개월에 한 번",
      temp: null,
      chem: "차아염소산나트륨, 수산화나트륨",
      pack: "500ml",
    },
    doseMl: { top: 500, drum: 50 },
    good: "권장 사용 주기와 통세척 코스가 없을 때의 방법이 분명합니다.",
    limit: "드럼세탁기에 쓰고 남은 450ml는 따로 보관해야 합니다.",
  },
  "homestar-perfect-washer": {
    short: "홈스타 퍼펙트 세탁조 클리너",
    family: "chlorine",
    facts: {
      target: "세탁조 찌든 오염",
      top: "450ml (한 통)",
      drum: "약 50ml",
      course: "통세척 또는 통살균 코스",
      cycle: "자료마다 달라 라벨 확인",
      temp: "상온~60℃ 이하",
      chem: "차아염소산나트륨, 수산화나트륨",
      pack: "450ml",
    },
    doseMl: { top: 450, drum: 50 },
    good: "사용 가능한 물 온도 상한(60℃)이 안내되어 있습니다.",
    limit: "60℃를 넘는 고온 코스에서는 유해가스가 생길 수 있어 코스 온도를 확인해야 합니다.",
  },
  "3m-pic10": {
    short: "3M PIC10",
    family: "solvent",
    facts: {
      target: "스티커·테이프 자국, 타르, 기름때, 페인트 자국, 크레용·유성 매직",
      dwell: "2~3분 (판매처 안내)",
      tool: "천이나 헤라로 닦음",
      chem: "석유계 용제, 오렌지 오일 성분",
      pack: "420ml (295g)",
      avoid: "민감한 플라스틱, 도장면은 먼저 시험",
    },
    good: "스티커 외에도 페인트, 크레용, 유성 매직 자국까지 용도가 넓습니다.",
    limit: "눈에 심한 손상을 줄 수 있어 보호장갑과 보안경이 필요합니다.",
  },
  "okong-sticker-remover": {
    short: "오공 스티커제거제",
    family: "solvent",
    facts: {
      target: "스티커·테이프·접착제 자국, 타르, 기름",
      dwell: "약 30초",
      tool: "용기에 달린 스크래퍼로 긁음",
      chem: "석유계 용제, 오렌지 추출물",
      pack: "250ml",
      avoid: "도장면 손상 주의, 사용 전 시험",
    },
    good: "스크래퍼가 달려 있어 도구를 따로 챙기지 않아도 되고 대기 시간이 짧습니다.",
    limit: "스크래퍼 톱니로 긁는 방식이라 표면이 상하지 않는지 살펴야 합니다.",
  },
};

const r = (key: string, label: string): CompareRow => ({ key, label });
const DRAIN_ROWS = [r("form", "제형"), r("target", "대상 막힘"), r("dose", "1회 사용량"), r("prevent", "예방용 사용량"), r("dwell", "기다리는 시간"), r("chem", "주요 성분"), r("pack", "용량"), r("avoid", "쓰면 안 되는 곳")];
const MOLD_ROWS = [r("form", "제형"), r("target", "쓰는 곳"), r("dwell", "기다리는 시간"), r("how", "사용 방법"), r("chem", "주요 성분"), r("pack", "용량"), r("avoid", "쓰면 안 되는 곳")];
const WASHER_ROWS = [r("target", "대상 오염"), r("top", "통돌이 1회"), r("drum", "드럼 1회"), r("course", "코스"), r("cycle", "권장 주기"), r("temp", "물 온도"), r("chem", "주요 성분"), r("pack", "용량")];
const STICKER_ROWS = [r("target", "지우는 오염"), r("dwell", "기다리는 시간"), r("tool", "제거 방법"), r("chem", "주요 성분"), r("pack", "용량"), r("avoid", "주의할 곳")];

const CHLORINE_CAUTION = "락스 성분입니다. 구연산·식초 등 다른 제품과 절대 섞지 말고, 고무장갑을 끼고 환기하세요.";
const DRAIN_DOSE = [{ key: "use", label: "1회 비용" }];
const WASHER_DOSE = [{ key: "top", label: "통돌이 1회 비용" }, { key: "drum", label: "드럼 1회 비용" }];
const WASHER_BLOGS = [
  "드럼세탁기-통세척-청소-방법-냄새-곰팡이-검은-찌꺼기-제거-방법",
  "통돌이-세탁기-청소-방법과탄산소다필터통세척-순서-총정리",
  "드럼세탁기-통세척-방법-과탄산소다-베이킹소다-구연산-청소방법",
];
const DRAIN_BLOGS = ["싱크대-배수구-냄새-제거-방법", MIX_BLOG];
const MOLD_BLOGS = ["식초로-곰팡이-제거된다는-말-진짜인가", MIX_BLOG];

export const COMPARISONS: Comparison[] = [
  {
    slug: "drain-cleaner",
    kind: "group",
    title: "배수구 세정제 비교: 펑크린·매직펑펑·펑크린 울트라겔 차이",
    shortTitle: "배수구 세정제 비교",
    description: "펑크린, 매직펑펑, 펑크린 울트라겔의 성분, 1회 사용량, 기다리는 시간, 쓰면 안 되는 곳을 제조사와 초록누리 자료로 비교했습니다.",
    answer: "세 제품 모두 수산화나트륨과 차아염소산나트륨을 쓰고 한 번에 500ml를 붓습니다. 여러 번 나눠 쓰거나 예방 관리를 하려면 액체형인 펑크린이나 매직펑펑이, 머리카락 막힘을 한 번만 해결하려면 1회분 겔 타입인 펑크린 울트라겔이 맞습니다.",
    picks: [
      { when: "여러 배수구를 자주 관리할 때", id: "homestar-magic-pungpung", why: "2L 한 통으로 네 번 쓸 수 있습니다." },
      { when: "가끔 쓰고 남는 양을 줄이고 싶을 때", id: "pungklin-drain-cleaner", why: "1L 한 통이 두 번 분량입니다." },
      { when: "머리카락 막힘을 한 번만 해결할 때", id: "pungklin-ultra-gel", why: "500ml 한 통을 그대로 다 붓습니다." },
    ],
    ids: ["pungklin-drain-cleaner", "homestar-magic-pungpung", "pungklin-ultra-gel"],
    rows: DRAIN_ROWS,
    doses: DRAIN_DOSE,
    caution: CHLORINE_CAUTION,
    faq: [
      { q: "기름으로 막힌 싱크대에 써도 되나요?", a: "안 됩니다. 세 제품 모두 기름 성분으로 막힌 배수구에는 쓰지 말라고 안내합니다." },
      { q: "변기가 막혔을 때 부어도 되나요?", a: "펑크린과 펑크린 울트라겔은 변기 사용을 금지합니다. 매직펑펑은 세면대, 욕조, 싱크대 배수구용으로 안내되어 있습니다." },
      { q: "두 제품을 같이 부으면 더 잘 뚫리나요?", a: "같이 쓰면 안 됩니다. 세 제품 모두 다른 제품과 섞으면 치명적인 손상을 입을 수 있다고 경고합니다." },
      { q: "막히기 전에 미리 써도 되나요?", a: "펑크린과 매직펑펑은 예방용으로 일주일에 한 번 100ml를 쓰도록 안내합니다." },
    ],
    blogSlugs: DRAIN_BLOGS,
  },
  {
    slug: "mold-remover",
    kind: "group",
    title: "곰팡이 제거제 비교: 유한락스·홈스타 바르는 타입과 뿌리는 타입",
    shortTitle: "곰팡이 제거제 비교",
    description: "유한락스 곰팡이제거제, 홈스타 뿌리는 곰팡이 싹, 바르는 곰팡이 싹, 락스와세제 3X의 쓰는 곳과 기다리는 시간, 주의할 재질을 비교했습니다.",
    answer: "네 제품 모두 락스 성분(차아염소산나트륨)으로 곰팡이를 지웁니다. 실리콘이나 줄눈처럼 좁은 곳은 바르는 젤 타입이, 욕실 벽처럼 넓은 곳은 뿌리는 스프레이 타입이 편합니다. 벽지에는 네 제품 모두 쓸 수 없습니다.",
    picks: [
      { when: "실리콘·줄눈 곰팡이만 지울 때", id: "homestar-mold-ssak-gel", why: "좁은 곳에 직접 바르는 젤 타입입니다." },
      { when: "타일과 실리콘을 함께 청소할 때", id: "yuhanrox-mold-remover", why: "부위별 사용법과 시간이 나와 있습니다." },
      { when: "넓은 곳을 비교적 빨리 끝낼 때", id: "homestar-mold-ssak-spray", why: "넓은 면에 뿌리는 750ml 스프레이입니다." },
      { when: "욕실 청소와 곰팡이 관리를 한 번에 할 때", id: "homestar-rox-3x-foam", why: "찌든 때와 냄새 제거를 겸합니다." },
    ],
    ids: ["yuhanrox-mold-remover", "homestar-mold-ssak-spray", "homestar-mold-ssak-gel", "homestar-rox-3x-foam"],
    rows: MOLD_ROWS,
    note: "홈스타 뿌리는 곰팡이 싹과 락스와세제 3X 폼스프레이(후로랄향)는 초록누리에 같은 신고번호(FA22-01-0842)로 올라 있습니다.",
    caution: CHLORINE_CAUTION,
    faq: [
      { q: "벽지 곰팡이에 뿌려도 되나요?", a: "안 됩니다. 네 제품 모두 벽지를 사용 금지 대상으로 안내합니다." },
      { q: "바르는 타입과 뿌리는 타입은 뭐가 다른가요?", a: "성분은 같은 염소계입니다. 바르는 타입은 줄눈과 실리콘에 직접 바르고, 뿌리는 타입은 30~40cm 이상 떨어져 넓은 면에 뿌립니다." },
      { q: "눈보다 높은 벽에는 어떻게 쓰나요?", a: "스프레이 제품은 직접 뿌리지 말고 스펀지나 천에 묻혀 쓰라고 안내합니다." },
      { q: "구연산으로 물때를 닦은 뒤 바로 써도 되나요?", a: "산성 성분과 락스가 만나면 염소가스가 생깁니다. 함께 쓰거나 곧바로 이어서 쓰지 마세요." },
    ],
    blogSlugs: MOLD_BLOGS,
  },
  {
    slug: "washer-cleaner",
    kind: "group",
    title: "세탁조 클리너 비교: 유한락스·홈스타 통돌이·드럼 사용량",
    shortTitle: "세탁조 클리너 비교",
    description: "유한락스 멀티액션 세탁조세정제와 홈스타 퍼펙트 세탁조 클리너의 통돌이·드럼 사용량, 코스, 사용 주기를 비교했습니다.",
    answer: "두 제품 모두 염소계이고 쓰는 방법이 거의 같습니다. 통돌이는 한 통을 다 넣고, 드럼은 약 50ml만 빈 세탁조에 직접 넣은 뒤 통세척 코스로 돌립니다.",
    picks: [
      { when: "통세척 코스가 없는 세탁기", id: "yuhanrox-multiaction-washer", why: "표준 코스로 돌리는 방법이 안내되어 있습니다." },
      { when: "물 온도 기준을 확인하고 쓰고 싶을 때", id: "homestar-perfect-washer", why: "60℃ 이하로 쓰도록 안내합니다." },
    ],
    ids: ["yuhanrox-multiaction-washer", "homestar-perfect-washer"],
    rows: WASHER_ROWS,
    doses: WASHER_DOSE,
    caution: `${CHLORINE_CAUTION}`,
    faq: [
      { q: "드럼세탁기에도 한 통을 다 넣나요?", a: "아닙니다. 두 제품 모두 드럼세탁기에는 약 50ml만 넣습니다." },
      { q: "세제 투입구에 넣어도 되나요?", a: "두 제품 모두 세제 투입구가 아닌 세탁조 안에 직접 넣으라고 안내합니다." },
      { q: "빨래와 같이 돌려도 되나요?", a: "안 됩니다. 세탁물이 탈색될 수 있으니 빈 세탁조에서 돌리고, 끝난 뒤 찌꺼기를 닦아 내세요." },
    ],
    blogSlugs: WASHER_BLOGS,
  },
  {
    slug: "pungklin-vs-magic-pungpung",
    kind: "vs",
    parent: "drain-cleaner",
    title: "펑크린 vs 매직펑펑 차이: 성분·사용량·용량 비교",
    shortTitle: "펑크린 vs 매직펑펑",
    description: "펑크린과 홈스타 매직펑펑의 주요 성분, 1회 사용량, 예방 사용량, 용량 차이를 비교했습니다.",
    answer: "펑크린과 매직펑펑은 주요 성분과 사용량이 같습니다. 둘 다 막혔을 때 500ml, 예방할 때 주 1회 100ml를 씁니다. 가장 큰 차이는 용량이라, 두 번 쓸 거면 1L 펑크린, 네 번 쓸 거면 2L 매직펑펑을 고르면 됩니다.",
    picks: [
      { when: "가끔 한두 번 쓴다면", id: "pungklin-drain-cleaner", why: "1L라 보관 부담이 적습니다." },
      { when: "주기적으로 관리한다면", id: "homestar-magic-pungpung", why: "2L로 더 여러 번 씁니다." },
    ],
    ids: ["pungklin-drain-cleaner", "homestar-magic-pungpung"],
    rows: DRAIN_ROWS,
    doses: DRAIN_DOSE,
    caution: CHLORINE_CAUTION,
    faq: [
      { q: "펑크린과 매직펑펑은 성분이 같나요?", a: "신고된 주요 성분은 둘 다 수산화나트륨과 차아염소산나트륨입니다. 성분별 함량은 공개 자료로 확인하지 못했습니다." },
      { q: "어느 쪽이 더 빨리 뚫리나요?", a: "매직펑펑은 약 30분, 펑크린은 30분 이상 기다리라고 안내합니다. 직접 시험한 결과가 없어 속도 순위는 매기지 않았습니다." },
    ],
    blogSlugs: DRAIN_BLOGS,
  },
  {
    slug: "yuhanrox-vs-homestar-mold",
    kind: "vs",
    parent: "mold-remover",
    title: "유한락스 곰팡이제거제 vs 홈스타 뿌리는 곰팡이 싹 차이",
    shortTitle: "유한락스 vs 홈스타 곰팡이 제거제",
    description: "유한락스 곰팡이제거제와 홈스타 뿌리는 곰팡이 싹의 기다리는 시간, 쓰는 곳, 용량, 주의사항을 비교했습니다.",
    answer: "둘 다 차아염소산나트륨을 쓰는 스프레이이고, 찌든 곰팡이는 똑같이 1~2시간 둡니다. 실리콘 곰팡이 사용법이 따로 나와 있는 제품을 원하면 유한락스가, 일반 곰팡이를 30분 만에 끝내고 넉넉한 용량을 원하면 홈스타가 맞습니다.",
    picks: [
      { when: "실리콘 곰팡이가 고민이라면", id: "yuhanrox-mold-remover", why: "화장지를 덧대 3~4시간 두는 방법이 있습니다." },
      { when: "가벼운 곰팡이를 자주 지운다면", id: "homestar-mold-ssak-spray", why: "기본 30분, 용량 750ml입니다." },
    ],
    ids: ["yuhanrox-mold-remover", "homestar-mold-ssak-spray"],
    rows: MOLD_ROWS,
    caution: CHLORINE_CAUTION,
    faq: [
      { q: "둘 중 어느 쪽이 더 독한가요?", a: "두 제품의 차아염소산나트륨 함량을 공개 자료로 확인하지 못해 세기는 비교하지 않았습니다." },
      { q: "금속 수전에 묻으면 어떻게 하나요?", a: "두 제품 모두 금속에 주의하라고 안내합니다. 묻었다면 바로 물로 충분히 헹구세요." },
    ],
    blogSlugs: MOLD_BLOGS,
  },
  {
    slug: "3m-pic10-vs-okong-sticker",
    kind: "vs",
    title: "3M PIC10 vs 오공 스티커제거제 차이 비교",
    shortTitle: "3M PIC10 vs 오공 스티커제거제",
    description: "3M 프리미엄 스티커 크리너 PIC10과 오공 스티커제거제의 용도, 기다리는 시간, 제거 방법, 용량을 비교했습니다.",
    answer: "스티커 자국만 간단히 지우려면 스크래퍼가 달린 오공이 편합니다. 페인트, 크레용, 유성 매직 자국까지 지워야 한다면 용도가 넓은 3M PIC10이 맞습니다.",
    picks: [
      { when: "스티커 자국만 지운다면", id: "okong-sticker-remover", why: "스크래퍼 일체형이고 약 30초면 됩니다." },
      { when: "여러 종류의 자국을 지운다면", id: "3m-pic10", why: "페인트와 유성 매직 자국에도 씁니다." },
    ],
    ids: ["3m-pic10", "okong-sticker-remover"],
    rows: STICKER_ROWS,
    caution: "두 제품 모두 불이 붙기 쉬운 스프레이입니다. 가스레인지 등 불기 근처에서 쓰지 말고 충분히 환기하세요.",
    faq: [
      { q: "플라스틱이나 페인트 면에 써도 되나요?", a: "표면이 상할 수 있습니다. 두 제품 모두 눈에 띄지 않는 곳에 먼저 시험해 보라고 안내합니다." },
      { q: "쓴 뒤에 물로 닦아야 하나요?", a: "오공은 깨끗한 물로 씻어 내라고 안내합니다. 3M PIC10은 필요할 때 젖은 천이나 물로 마무리합니다." },
    ],
    blogSlugs: ["guide-5deab86a"],
  },
];

const q = (q: string, v: Verdict, a: string): UsageQa => ({ q, v, a });
const NO_MIX = q("다른 세제와 섞어 써도 되나요?", "no", "다른 제품과 섞으면 인체에 치명적인 손상을 입을 수 있다고 경고합니다.");
const NO_WALLPAPER = q("벽지에 써도 되나요?", "no", "벽지는 사용 금지 대상입니다.");

export const USAGE_QA: Record<string, UsageQa[]> = {
  "pungklin-drain-cleaner": [
    q("변기에 부어도 되나요?", "no", "변기에는 사용하지 말라고 안내합니다."),
    q("기름으로 막힌 싱크대에 써도 되나요?", "no", "동물성 지방이나 식용유로 막힌 배수구에는 쓸 수 없습니다."),
    q("오래된 배관에 써도 되나요?", "no", "노후된 배수관과 손상된 세면대 부속품에는 쓰지 않습니다."),
    q("막히기 전 예방용으로 써도 되나요?", "yes", "주 1회 100ml를 쓰도록 안내합니다."),
  ],
  "pungklin-ultra-gel": [
    q("변기에 부어도 되나요?", "no", "변기에는 사용하지 말라고 안내합니다."),
    q("물이 전혀 안 내려갈 때 써도 되나요?", "no", "완전히 막힌 배수관에는 쓸 수 없습니다."),
    q("머리카락으로 막힌 배수구에 맞나요?", "yes", "머리카락 같은 단백질 뭉치로 막힌 배수관용입니다."),
    q("기름 막힘에도 되나요?", "no", "지방질이나 기름 성분으로 막힌 배수관에는 쓰지 않습니다."),
  ],
  "homestar-magic-pungpung": [
    q("싱크대 배수구에 써도 되나요?", "caution", "음식물 찌꺼기에는 쓸 수 있지만 기름으로 막혔다면 쓰면 안 됩니다."),
    q("세면대와 욕조 배수구에 써도 되나요?", "yes", "머리카락으로 막힌 세면대·욕조 배수구에 씁니다."),
    q("알루미늄 배수구에 써도 되나요?", "no", "알루미늄, 동, 도금류 등 스테인리스 외 금속은 변색·부식될 수 있습니다."),
    NO_MIX,
  ],
  "yuhanrox-mold-remover": [
    q("실리콘 곰팡이에 써도 되나요?", "yes", "화장지를 덧대 뿌리고 3~4시간 뒤 헹굽니다."),
    NO_WALLPAPER,
    q("대리석이나 욕조에 써도 되나요?", "caution", "보이지 않는 곳에서 변색되는지 먼저 확인해야 합니다."),
    q("옷이나 커튼에 써도 되나요?", "no", "섬유에는 사용하지 않습니다."),
  ],
  "homestar-mold-ssak-spray": [
    q("변기에 써도 되나요?", "yes", "3~4회 뿌리고 30분 뒤 헹굽니다."),
    NO_WALLPAPER,
    q("실리콘에 써도 되나요?", "caution", "일부 실리콘은 변색될 수 있어 먼저 시험해야 합니다."),
    q("공기 중에 뿌려도 되나요?", "no", "공기 소독 용도로 쓰지 않습니다."),
  ],
  "homestar-mold-ssak-gel": [
    q("실리콘과 줄눈에 써도 되나요?", "yes", "물기를 닦고 바른 뒤 1시간 후 헹굽니다."),
    NO_WALLPAPER,
    q("분무기에 덜어 써도 되나요?", "no", "분무기에 담아 뿌리지 말라고 안내합니다."),
  ],
  "homestar-rox-3x-foam": [
    q("싱크대 배수구에 써도 되나요?", "yes", "3~4회 뿌리고 30분 뒤 헹굽니다."),
    NO_WALLPAPER,
    q("뿌리고 오래 둬도 되나요?", "no", "오래 두면 변색이나 부식이 생길 수 있습니다."),
  ],
  "yuhanrox-multiaction-bath": [
    q("스테인리스에 써도 되나요?", "caution", "오래 두면 변색·부식될 수 있어 쓰고 바로 물로 닦아야 합니다."),
    NO_WALLPAPER,
    q("나무에 써도 되나요?", "no", "목재에는 사용하지 않습니다."),
  ],
  "yuhanrox-multiaction-washer": [
    q("드럼세탁기에 써도 되나요?", "yes", "50ml만 넣고 통세척 코스로 돌립니다."),
    q("세제 투입구에 넣어도 되나요?", "no", "빈 세탁조에 직접 넣습니다."),
    q("통세척 코스가 없어도 되나요?", "yes", "통돌이는 표준 코스 고수위, 드럼은 표준 코스로 돌립니다."),
  ],
  "homestar-perfect-washer": [
    q("드럼세탁기에 써도 되나요?", "yes", "약 50ml를 세탁조 안에 넣습니다."),
    q("뜨거운 물로 돌려도 되나요?", "caution", "60℃ 이하에서만 씁니다. 더 높으면 유해가스가 생길 수 있습니다."),
    q("세제 투입구에 넣어도 되나요?", "no", "세탁조 안에 직접 넣습니다."),
  ],
  "homestar-pink-power-shower": [
    q("샤워부스 유리에 써도 되나요?", "yes", "뿌리고 10분 뒤 문질러 헹굽니다."),
    q("거울에 써도 되나요?", "no", "신고된 주의사항에 거울 사용 금지가 있습니다."),
    q("대리석에 써도 되나요?", "no", "대리석과 천연석에는 쓰지 않습니다."),
    q("스테인리스에 써도 되나요?", "yes", "사용 가능한 재질로 안내되어 있습니다. 오래 두지 말고 헹구세요."),
  ],
  "homestar-pink-power-bath": [
    q("변기와 세면대에 써도 되나요?", "yes", "뿌리고 약 10분 뒤 닦아 헹굽니다."),
    q("대리석에 써도 되나요?", "no", "대리석과 천연석에는 쓰지 않습니다."),
    q("락스와 같이 써도 되나요?", "no", "락스류를 비롯한 다른 제품과 섞으면 안 됩니다."),
  ],
  "homestar-pink-power-kitchen": [
    q("가스레인지와 후드에 써도 되나요?", "caution", "쓸 수 있지만 뜨거울 때는 피하고 식힌 뒤 사용합니다."),
    q("대리석 조리대에 써도 되나요?", "no", "대리석과 천연석에는 쓰지 않습니다."),
    q("알루미늄에 써도 되나요?", "caution", "쓰기 전에 이상이 없는지 확인해야 합니다."),
  ],
  "3m-pic10": [
    q("유성 매직이나 크레용 자국에 써도 되나요?", "yes", "제조사가 안내하는 용도입니다."),
    q("플라스틱에 써도 되나요?", "caution", "일부 플라스틱은 손상될 수 있어 먼저 시험해야 합니다."),
    q("가스레인지 근처에서 써도 되나요?", "no", "불이 매우 잘 붙는 스프레이라 불꽃과 열을 피해야 합니다."),
  ],
  "okong-sticker-remover": [
    q("페인트 칠한 면에 써도 되나요?", "caution", "도장면이 상할 수 있어 반드시 먼저 시험해야 합니다."),
    q("타르 자국에도 되나요?", "yes", "타르와 기름 제거에도 씁니다."),
    q("불 근처에서 써도 되나요?", "no", "주변에 불꽃이 없는지 확인하고, 열에 노출되면 용기가 터질 수 있습니다."),
  ],
  "muttaezero-kitchen": [
    q("레인지후드와 오븐에 써도 되나요?", "yes", "주방 설비의 기름때용입니다. 1시간 안에 찬물로 헹구세요."),
    q("알루미늄에 써도 되나요?", "caution", "변색될 수 있어 먼저 시험해야 합니다."),
    NO_MIX,
  ],
  "astonish-multi-kitchen": [
    q("그릇이나 도마에 써도 되나요?", "no", "설거지용이 아니어서 식품에 직접 닿는 곳에는 쓰지 않습니다."),
    q("원목에 써도 되나요?", "no", "코팅되지 않은 나무에는 쓰지 않습니다."),
    NO_MIX,
  ],
  "astonish-floor": [
    q("마루에 써도 되나요?", "caution", "코팅된 마루에 씁니다. 미온수 500ml에 6ml를 희석하세요."),
    q("카펫에 써도 되나요?", "no", "카펫과 섬유에는 쓰지 않습니다."),
    q("분무기에 담아 써도 되나요?", "no", "분무기에 담아 뿌리지 말라고 안내합니다."),
  ],
  "astonish-bubble-bath": [
    q("수전에 써도 되나요?", "yes", "뿌린 뒤 반드시 닦거나 헹굽니다."),
    q("대리석에 써도 되나요?", "no", "변색될 수 있어 대리석과 석회석에는 쓰지 않습니다."),
    NO_MIX,
  ],
  "frosch-raspberry-toilet": [
    q("변기 요석에 써도 되나요?", "yes", "5~10분 두었다가 물을 내리고 필요하면 솔질합니다."),
    q("대리석 바닥에 흘려도 되나요?", "no", "대리석처럼 산에 약한 표면에는 쓰지 않습니다."),
    NO_MIX,
  ],
  "homestar-max-perfect-toilet": [
    q("반만 나눠 써도 되나요?", "no", "1제와 2제를 한 번에 전부 써야 합니다."),
    q("세면대나 배수구에 써도 되나요?", "no", "변기 세정 전용입니다."),
    NO_MIX,
  ],
  "dash-waterpop": [
    q("수전과 유리에 써도 되나요?", "yes", "잠깐 두었다가 헹구고 물기를 닦습니다."),
    q("타일 줄눈에 오래 둬도 되나요?", "no", "재질에 따라 줄눈이 녹을 수 있어 빨리 헹궈야 합니다."),
    NO_MIX,
  ],
  "homevaccine-robot": [
    q("원목 바닥에 써도 되나요?", "caution", "손상이나 변색이 우려되면 눈에 띄지 않는 곳에 먼저 시험합니다."),
    q("많이 넣으면 더 잘 닦이나요?", "no", "많이 넣으면 바닥이 미끄러울 수 있습니다. 물 1L에 5ml만 넣으세요."),
    q("분무기에 담아 써도 되나요?", "no", "분무기에 담아 뿌리지 말라고 안내합니다."),
  ],
};

function NO_MIX_FIRE(): UsageQa {
  return q("불 근처에서 써도 되나요?", "no", "주변에 불꽃이 없는지 확인하고, 열에 노출되면 용기가 터질 수 있습니다.");
}

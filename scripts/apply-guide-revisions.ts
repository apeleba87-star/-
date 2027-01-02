import fs from "fs";
import path from "path";
import { createRequire } from "module";

// 가정용 가이드 4건 수정안 (docs/growth/log.md G2). 근거는 각 제품 카탈로그의 희석비·주의사항.
// 미리보기: npx tsx scripts/apply-guide-revisions.ts
// 반영:     npx tsx scripts/apply-guide-revisions.ts --apply   (원본은 scripts/.cache에 백업)
// 되돌리기: npx tsx scripts/apply-guide-revisions.ts --restore
process.loadEnvFile(path.join(process.cwd(), ".env.local"));

const req = createRequire(path.join(process.cwd(), "package.json"));
const Module = req("module");
const origLoad = Module._load;
Module._load = function (name: string, ...rest: unknown[]) {
  return name === "server-only" ? {} : origLoad.call(this, name, ...rest);
};

type Rec = { label: string; rating: number; dilution: string; productId?: string };
type Detail = { summary?: string; methodSteps?: string[]; cautions?: string[]; recommendations?: Rec[] };
type Revision = { id: string; reviewedAt: string; why: string; change: (d: Detail) => Detail };

const TORNADO = "토네이도 (Tornado)";

const REVISIONS: Revision[] = [
  {
    id: "home__windows__window__lime-deposit",
    reviewedAt: "2026-07-14T13:15:12.454+00:00",
    why: "석회 제거 첫 추천이 알칼리성 제품이고, 2단계 엑손 포르테는 알루미늄 사용 금지인 강알칼리 기름때 세정제",
    change: (d) => ({
      ...d,
      summary: "유리창에 하얗게 굳은 물때는 대부분 석회입니다. 구연산 같은 산성 세정제로 녹여서 닦습니다.",
      recommendations: [
        { label: "구연산", rating: 5, dilution: "물 1L에 20~50g" },
        { label: "DASH 워터팝 클리너", rating: 4, dilution: "원액 사용", productId: "dash-waterpop" },
        { label: "제트 액티브 (Jet Active)", rating: 4, dilution: "원액 사용", productId: "kiehl-jet-active" },
      ],
      methodSteps: [
        "유리의 먼지와 모래를 물로 씻어내거나 젖은 천으로 닦아냅니다.",
        "물 1L에 구연산 20~50g을 녹입니다. 세 가지 세제 중 하나만 골라 씁니다.",
        "천이나 스펀지에 묻혀 물때 위에 바르고, 마르기 전에 부드럽게 문지릅니다.",
        "깨끗한 물을 적신 천으로 세제를 닦아냅니다.",
        "마른 극세사 천이나 스퀴지로 물기를 없앱니다. 남아 있으면 같은 과정을 반복합니다.",
        "그래도 남으면 유리창 물때용 제트 액티브를 흔들어 젖은 유리에 바르고 부드럽게 문지른 뒤 헹굽니다.",
      ],
      cautions: [
        "락스 등 다른 세제와 절대 섞지 않습니다.",
        "필름이나 발수·자외선 차단 코팅이 된 유리에는 쓰지 않습니다.",
        "알루미늄 창틀, 대리석, 자연석에 묻으면 바로 물로 닦아냅니다.",
        "고무장갑을 끼고, 손이 닿지 않는 바깥 유리는 전문가에게 맡깁니다.",
      ],
    }),
  },
  {
    id: "home__restroom__tile__lime-deposit",
    reviewedAt: "2026-07-20T05:25:43.369+00:00",
    why: "가정용 가이드가 pH 0.5 업소용 강산 세정제의 원액 사용을 안내",
    change: (d) => ({
      ...d,
      summary: "타일에 하얗게 굳은 오염은 대부분 석회입니다. 가정용 산성 물때 세정제로 짧게 불려 닦습니다.",
      recommendations: [
        { label: "홈스타 핑크파워 샤워부스 찌든 물때 클리너", rating: 5, dilution: "원액 사용", productId: "homestar-pink-power-shower" },
        { label: "다이소 요석·석회 강력 제거제", rating: 4, dilution: "원액 사용", productId: "daiso-urine-lime-remover" },
        { label: "칼리넥스 (Calinex)", rating: 3, dilution: "1:16~1:80", productId: "kiehl-kallinex" },
      ],
      methodSteps: [
        "환기하고 고무장갑을 낀 뒤, 눈에 띄지 않는 곳에 먼저 시험합니다.",
        "세제 하나를 골라 석회 부위에 뿌립니다. 눈보다 높은 곳은 스펀지에 묻혀 바릅니다.",
        "홈스타는 10분, 다이소 제품은 약 5분 둡니다.",
        "솔이나 부드러운 수세미로 문지릅니다.",
        "깨끗한 물로 충분히 헹굽니다. 남아 있으면 오래 두지 말고 같은 과정을 반복합니다.",
      ],
      cautions: [
        "락스 등 염소계 세정제와 절대 혼합하지 않습니다.",
        "대리석, 자연석 등 산에 약한 재질에는 사용하지 않습니다.",
        "수전이나 시멘트 줄눈에 오래 두지 않습니다.",
        "칼리넥스는 1:16~1:80으로 희석해 쓰고 분무기에 담아 분사하지 않습니다. 보안경을 함께 씁니다.",
      ],
    }),
  },
  {
    id: "home__restroom__ceiling__nicotine",
    reviewedAt: "2026-07-15T02:56:49.231+00:00",
    why: "토네이도 원액 안내. 카탈로그의 최대 농도는 1:10",
    change: (d) => ({
      ...d,
      recommendations: [{ label: TORNADO, rating: 5, dilution: "1:10~1:50", productId: "kiehl-tornado" }],
      methodSteps: d.methodSteps?.map((s) => s.replace("심한 니코틴은 원액", "심한 니코틴은 1:10")),
    }),
  },
  {
    id: "home__windows__sash-rail__stubborn-grease",
    reviewedAt: "2026-07-14T12:46:19.398+00:00",
    why: "카드(1:100)와 절차(1:50)의 희석비가 다르고 PB-1 제품 링크가 없음",
    change: (d) => ({
      ...d,
      recommendations: [
        { label: TORNADO, rating: 5, dilution: "1:50~1:100", productId: "kiehl-tornado" },
        { label: "피비원 (PB-1)", rating: 3, dilution: "1:20", productId: "pb-1" },
      ],
      cautions: [...(d.cautions ?? []), "피비원은 알루미늄 샷시와 코팅·필름이 있는 면에 쓰지 않습니다."],
    }),
  },
];

type Row = { id: string; title: string; description: string | null; product_ids: string[]; detail: Detail; updated_at: string };
const BACKUP = path.join(process.cwd(), "scripts", ".cache", "guide-revisions-backup.json");

async function main() {
  const { createServiceSupabase } = await import("../lib/supabase-server");
  const sb = createServiceSupabase();
  const table = () => sb.from("cleaning_solution_pages");

  if (process.argv.includes("--restore")) {
    const rows: Row[] = JSON.parse(fs.readFileSync(BACKUP, "utf8"));
    for (const r of rows) {
      const { error } = await table().update({ description: r.description, product_ids: r.product_ids, detail: r.detail, updated_at: r.updated_at }).eq("id", r.id);
      if (error) throw new Error(error.message);
      console.log("복구:", r.title);
    }
    return;
  }

  const { data, error } = await table().select("id,title,description,product_ids,detail,updated_at").in("id", REVISIONS.map((r) => r.id));
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Row[];
  const plans = REVISIONS.flatMap((rev) => {
    const row = rows.find((r) => r.id === rev.id);
    if (!row || Date.parse(row.updated_at) !== Date.parse(rev.reviewedAt)) {
      console.log("건너뜀(검토 뒤 수정됨):", rev.id);
      return [];
    }
    const detail = rev.change(row.detail);
    const product_ids = (detail.recommendations ?? []).flatMap((r) => (r.productId ? [r.productId] : []));
    const description = detail.summary !== row.detail.summary ? detail.summary ?? row.description : row.description;
    return [{ rev, row, next: { detail, product_ids, description } }];
  });

  for (const p of plans) console.log(`\n## ${p.row.title}\n${p.rev.why}\n${JSON.stringify(p.next.detail, null, 1)}`);
  if (!process.argv.includes("--apply")) {
    console.log(`\n미리보기 ${plans.length}건. 반영하려면 --apply`);
    return;
  }
  if (!plans.length) return;
  if (fs.existsSync(BACKUP)) throw new Error("백업 파일이 이미 있습니다: " + BACKUP);
  fs.mkdirSync(path.dirname(BACKUP), { recursive: true });
  fs.writeFileSync(BACKUP, JSON.stringify(plans.map((p) => p.row), null, 1));
  for (const p of plans) {
    const res = await table().update({ ...p.next, updated_at: new Date().toISOString() }).eq("id", p.row.id).eq("updated_at", p.row.updated_at).select("id");
    if (res.error) throw new Error(res.error.message);
    console.log(res.data?.length ? "반영:" : "건너뜀:", p.row.title);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

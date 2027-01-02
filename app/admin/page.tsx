import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { ADMIN_HUBS } from "@/lib/admin/nav-config";
import { DEPT_PLANS } from "@/lib/admin/dept-plan";
import { isOverdue, plansIn, todayKst } from "@/lib/admin/dept-plan-core";

export default async function AdminDashboardPage() {
  const supabase = await createServerSupabase();

  const [
    { count: postsCount },
    { count: reportsCount },
    { count: usersCount },
    inquiryRes,
  ] = await Promise.all([
    supabase.from("posts").select("*", { count: "exact", head: true }),
    supabase.from("reports").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("cleaning_inquiries").select("*", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const inquiryPending = inquiryRes.error ? 0 : (inquiryRes.count ?? 0);
  const today = todayKst();
  const overdue = DEPT_PLANS.filter((p) => isOverdue(p, today)).length;
  const count = (r: "week" | "month") => plansIn(r, today, DEPT_PLANS).filter((p) => !isOverdue(p, today)).length;

  return (
    <div>
      <h1 className="mb-8 text-2xl font-bold text-slate-900">관리자 대시보드</h1>

      <Link
        href="/admin/command"
        className="mb-8 block rounded-2xl border-2 border-slate-900 bg-slate-900 px-5 py-4 text-white transition hover:bg-slate-800"
      >
        <h2 className="font-black">총괄 보드</h2>
        <p className="mt-1 text-sm text-slate-200">
          대표 지시, 부서 처리, 결과, 다음 할 일을 한눈에 봅니다.
        </p>
      </Link>

      <Link
        href="/admin/plan"
        className="-mt-5 mb-8 block rounded-2xl border-2 border-slate-900 bg-white px-5 py-4 transition hover:bg-slate-50"
      >
        <h2 className="font-black text-slate-900">실행계획</h2>
        <p className="mt-1 text-sm text-slate-700">
          이번 주 {count("week")}건 · 이번 달 {count("month")}건
          {overdue ? <span className="font-bold text-red-700"> · 기한 지남 {overdue}건</span> : null}
        </p>
      </Link>

      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold text-slate-500">콘텐츠 편집</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/admin/blog"
            className="block rounded-2xl border-2 border-violet-800 bg-violet-50 px-5 py-4 transition hover:bg-violet-100"
          >
            <h3 className="font-black text-violet-950">청소지식</h3>
            <p className="mt-1 text-sm text-violet-900/80">직접 작성 · 다음 글·제품 연결 · /blog</p>
          </Link>
          <Link
            href="/admin/practice"
            className="block rounded-2xl border-2 border-emerald-800 bg-emerald-50 px-5 py-4 transition hover:bg-emerald-100"
          >
            <h3 className="font-black text-emerald-950">청소업 실무</h3>
            <p className="mt-1 text-sm text-emerald-900/80">칸(메뉴) 추가·수정·삭제 · 글 작성 · /practice</p>
          </Link>
          <Link
            href="/admin/solutions"
            className="block rounded-2xl border-2 border-teal-800 bg-teal-50 px-5 py-4 transition hover:bg-teal-100"
          >
            <h3 className="font-black text-teal-950">검색어 솔루션</h3>
            <p className="mt-1 text-sm text-teal-900/80">목록 → 편집하기 / 새로 만들기</p>
          </Link>
          <Link
            href="/admin/places"
            className="block rounded-2xl border-2 border-slate-800 bg-slate-50 px-5 py-4 transition hover:bg-slate-100"
          >
            <h3 className="font-black text-slate-950">장소별 청소 방법</h3>
            <p className="mt-1 text-sm text-slate-700/80">장소 → 할 일 · 루틴·동선 매뉴얼</p>
          </Link>
          <Link
            href="/admin/materials"
            className="block rounded-2xl border-2 border-amber-800 bg-amber-50 px-5 py-4 transition hover:bg-amber-100"
          >
            <h3 className="font-black text-amber-950">재질별 표면 안전</h3>
            <p className="mt-1 text-sm text-amber-900/80">금기 · 권장 · 일상 관리</p>
          </Link>
          <Link
            href="/admin/equipment"
            className="block rounded-2xl border-2 border-sky-800 bg-sky-50 px-5 py-4 transition hover:bg-sky-100"
          >
            <h3 className="font-black text-sky-950">청소장비</h3>
            <p className="mt-1 text-sm text-sky-900/80">장비 마스터 · 대표 이미지 업로드 · /equipment</p>
          </Link>
          <Link
            href="/admin/knowledge-hub"
            className="block rounded-2xl border border-slate-200 bg-white px-5 py-4 transition hover:border-teal-300"
          >
            <h3 className="font-bold text-slate-900">지식 허브 (마스터)</h3>
            <p className="mt-1 text-sm text-slate-500">제품 판매 링크 · 가이드 편집 링크</p>
          </Link>
          <Link
            href="/admin/vault"
            className="block rounded-2xl border border-dashed border-amber-300 bg-amber-50/50 px-5 py-4 transition hover:border-amber-400"
          >
            <h3 className="font-bold text-amber-950">보관함 (숨김 기능)</h3>
            <p className="mt-1 text-sm text-amber-900/80">마감·마켓·레이더 등 — cron 중지, 화면만 보관</p>
          </Link>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/users" className="card block hover:border-blue-200">
          <h3 className="text-sm font-medium text-slate-500">총 사용자</h3>
          <p className="mt-1 text-2xl font-bold text-slate-800">{usersCount ?? 0}명</p>
        </Link>
        <Link href="/admin/cleaning-inquiries?status=pending" className="card block hover:border-teal-200">
          <h3 className="text-sm font-medium text-slate-500">견적 문의 (대기)</h3>
          <p className="mt-1 text-2xl font-bold text-teal-800">{inquiryPending}건</p>
        </Link>
        <Link href="/admin/posts" className="card block hover:border-blue-200">
          <h3 className="text-sm font-medium text-slate-500">글</h3>
          <p className="mt-1 text-2xl font-bold text-slate-800">{postsCount ?? 0}개</p>
        </Link>
        <Link href="/admin/reports" className="card block hover:border-blue-200">
          <h3 className="text-sm font-medium text-slate-500">신고 대기</h3>
          <p className="mt-1 text-2xl font-bold text-slate-800">{reportsCount ?? 0}건</p>
        </Link>
      </div>
      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">업무 메뉴</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ADMIN_HUBS.map((hub) => (
            <Link
              key={hub.id}
              href={hub.href}
              className="card block hover:border-slate-300 hover:shadow-sm"
            >
              <h3 className="font-medium text-slate-900">{hub.label}</h3>
              <p className="mt-1 text-sm text-slate-500">{hub.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

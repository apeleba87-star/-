import type { Metadata } from "next";
import { redirect } from "next/navigation";
import DeptPlanBoard from "@/components/admin/DeptPlanBoard";
import { DEPT_PLANS, WEEKLY_ROUTINES } from "@/lib/admin/dept-plan";
import { todayKst } from "@/lib/admin/dept-plan-core";
import { createServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "실행계획",
  robots: { index: false, follow: false },
};

export default async function AdminPlanPage() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/plan");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin" && profile?.role !== "editor") redirect("/?admin_required=1");

  return <DeptPlanBoard plans={DEPT_PLANS} routines={WEEKLY_ROUTINES} today={todayKst()} />;
}

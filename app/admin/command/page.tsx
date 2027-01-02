import type { Metadata } from "next";
import Link from "next/link";
import DeptCommandBoard from "@/components/admin/DeptCommandBoard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "총괄 보드",
  robots: { index: false, follow: false },
};

export default function AdminCommandPage() {
  return (
    <>
      <Link href="/admin/plan" className="mb-4 inline-block text-sm font-semibold text-blue-700 underline">
        이번 주·이번 달 실행계획 보기
      </Link>
      <DeptCommandBoard />
    </>
  );
}

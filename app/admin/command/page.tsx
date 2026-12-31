import type { Metadata } from "next";
import DeptCommandBoard from "@/components/admin/DeptCommandBoard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "총괄 보드",
  robots: { index: false, follow: false },
};

export default function AdminCommandPage() {
  return <DeptCommandBoard />;
}

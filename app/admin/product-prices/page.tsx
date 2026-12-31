import Link from "next/link";
import { redirect } from "next/navigation";
import AdminProductPricesPanel from "@/components/admin/AdminProductPricesPanel";
import { listAdminCatalogProducts } from "@/lib/knowledge-hub/product-catalog";
import { loadCurrentProductPriceSnapshots } from "@/lib/knowledge-hub/product-prices";
import { createServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

async function requirePriceViewer() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/product-prices");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin" && profile?.role !== "editor") redirect("/?admin_required=1");
}

export default async function AdminProductPricesPage() {
  await requirePriceViewer();
  const [catalog, loaded] = await Promise.all([
    listAdminCatalogProducts(),
    loadCurrentProductPriceSnapshots(),
  ]);
  const products = catalog
    .filter((p) => !p.isDeleted)
    .map((p) => ({ id: p.id, brand: p.brand, name: p.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "ko"));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">
          <Link href="/admin/knowledge-hub" className="font-semibold text-teal-800 hover:underline">
            지식 허브
          </Link>
        </p>
        <h1 className="mt-2 text-2xl font-black text-slate-900">용량별 판매가</h1>
        <p className="mt-1 text-sm text-slate-600">
          스마트스토어 용량 가격을 조사일과 출처와 함께 저장합니다. 공개 화면의 비용 비교는 아직 켜지 않습니다.
        </p>
      </div>
      <AdminProductPricesPanel
        products={products}
        snapshots={loaded.ok ? loaded.rows : []}
        missingTable={!loaded.ok && loaded.missingTable}
        loadError={!loaded.ok && !loaded.missingTable ? loaded.error : null}
      />
    </div>
  );
}

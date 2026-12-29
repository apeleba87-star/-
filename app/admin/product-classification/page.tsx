import Link from "next/link";
import { classifyProduct } from "@/lib/knowledge-hub/masters/classify-product";
import { listAdminCatalogProducts } from "@/lib/knowledge-hub/product-catalog";

export const dynamic = "force-dynamic";

function join(values: string[]): string {
  return values.length ? values.join(", ") : "—";
}

export default async function AdminProductClassificationPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;
  const catalog = await listAdminCatalogProducts();
  const rows = catalog
    .filter((p) => !p.isDeleted)
    .map((p) => ({ product: p, classified: classifyProduct(p) }))
    .filter(({ classified }) => {
      if (filter === "unmapped") return classified.unmappedPhrases.length > 0;
      if (filter === "held") return classified.heldPhrases.length > 0;
      return true;
    });

  const unmappedCount = catalog.filter(
    (p) => !p.isDeleted && classifyProduct(p).unmappedPhrases.length > 0
  ).length;
  const heldCount = catalog.filter(
    (p) => !p.isDeleted && classifyProduct(p).heldPhrases.length > 0
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">
          <Link href="/admin/knowledge-hub" className="font-semibold text-teal-800 hover:underline">
            지식 허브
          </Link>
        </p>
        <h1 className="mt-2 text-2xl font-black text-slate-900">제품 분류 검토</h1>
        <p className="mt-1 text-sm text-slate-600">
          사용자 화면에는 마스터 이름만 보이고, 제품 원문은 여기서 확인합니다. 보류 문구는 너무 넓어서
          대표 오염으로 쓰지 않습니다.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link
          href="/admin/product-classification"
          className={`rounded-full px-3 py-1.5 font-semibold ${
            !filter ? "bg-slate-900 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"
          }`}
        >
          전체 {catalog.filter((p) => !p.isDeleted).length}
        </Link>
        <Link
          href="/admin/product-classification?filter=unmapped"
          className={`rounded-full px-3 py-1.5 font-semibold ${
            filter === "unmapped" ? "bg-slate-900 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"
          }`}
        >
          미매핑 {unmappedCount}
        </Link>
        <Link
          href="/admin/product-classification?filter=held"
          className={`rounded-full px-3 py-1.5 font-semibold ${
            filter === "held" ? "bg-slate-900 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"
          }`}
        >
          보류 {heldCount}
        </Link>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-slate-500">
                <th className="px-4 py-2 font-medium">제품</th>
                <th className="px-4 py-2 font-medium">오염</th>
                <th className="px-4 py-2 font-medium">장소</th>
                <th className="px-4 py-2 font-medium">재질</th>
                <th className="px-4 py-2 font-medium">보류</th>
                <th className="px-4 py-2 font-medium">미매핑</th>
                <th className="px-4 py-2 font-medium">원문</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ product, classified }) => (
                <tr key={product.id} className="border-t border-slate-100 align-top">
                  <td className="px-4 py-3">
                    <Link href={`/products/${product.id}`} className="font-bold text-slate-900 hover:underline">
                      {product.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {product.brand} · {product.id}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-800">{join(classified.contaminantNames)}</td>
                  <td className="px-4 py-3 text-slate-800">
                    {join([...classified.placeNames, ...classified.spaceNames, ...classified.partNames])}
                    {classified.jobNames.length ? (
                      <p className="mt-1 text-xs text-slate-500">작업 {join(classified.jobNames)}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-slate-800">{join(classified.materialNames)}</td>
                  <td className="px-4 py-3 text-amber-800">{join(classified.heldPhrases)}</td>
                  <td className="px-4 py-3 text-rose-800">{join(classified.unmappedPhrases)}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    <p>오염 {(product.contaminantsRaw ?? []).join(" · ") || "—"}</p>
                    <p className="mt-1">장소 {(product.mainUse ?? []).join(" · ") || "—"}</p>
                    <p className="mt-1">재질 {(product.materialsRaw ?? []).join(" · ") || "—"}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

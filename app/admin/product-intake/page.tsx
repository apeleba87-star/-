import AdminProductIntakePanel from "@/components/admin/AdminProductIntakePanel";
import { listContaminants, listMaterials } from "@/lib/knowledge-hub/cleaning-knowledge/get-knowledge";
import { listProductIntake } from "@/lib/knowledge-hub/product-intake/store";

export const dynamic = "force-dynamic";

export default async function AdminProductIntakePage() {
  const result = await listProductIntake();
  const materialNames = Object.fromEntries(listMaterials().map((m) => [m.id, m.name]));
  const contaminantNames = Object.fromEntries(listContaminants().map((c) => [c.id, c.name]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900">제품 인입 승인</h1>
        <p className="mt-1 text-sm text-slate-600">
          외부(Content OS)가 보낸 제품 제안입니다. 여기서 승인하기 전에는 공개되지 않습니다. 승인하면 지식 허브
          제품 DB에 추가됩니다.
        </p>
      </div>

      {result.ok ? (
        <AdminProductIntakePanel
          rows={result.rows}
          materialNames={materialNames}
          contaminantNames={contaminantNames}
        />
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">대기함을 불러오지 못했습니다. ({result.error})</p>
          {result.message ? <p className="mt-1">{result.message}</p> : null}
        </div>
      )}
    </div>
  );
}

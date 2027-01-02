import AffiliateSlotEditor, { type AffiliateSlot } from "@/components/admin/AffiliateSlotEditor";
import AffiliateWeeklyView from "@/components/admin/AffiliateWeeklyView";
import { equipmentSlotId, isExtraSalesSlot, SUPPLY_SLOTS } from "@/lib/affiliate/supply-slots";
import { affiliateRange, buildAffiliateWeekly, revenueCutoff } from "@/lib/analytics/affiliate-weekly";
import { loadCoupangRevenue } from "@/lib/coupang-partners/reports";
import { listAdminEquipment } from "@/lib/knowledge-hub/equipment/equipment-store";
import { loadProductSalesClickStats } from "@/lib/knowledge-hub/product-sales-clicks";
import { createClient } from "@/lib/supabase-server";

export async function AffiliateWeeklySection() {
  const now = Date.now();
  const range = affiliateRange(now);
  const [clicks, revenue] = await Promise.all([
    loadProductSalesClickStats(range).catch((e) => {
      console.error("[affiliate-weekly] clicks failed", e instanceof Error ? e.message : e);
      return null;
    }),
    loadCoupangRevenue(range.from, revenueCutoff(now)),
  ]);
  return <AffiliateWeeklyView data={buildAffiliateWeekly({ ...range, clicks, revenue })} />;
}

async function loadSlots(): Promise<{ slots: AffiliateSlot[]; equipmentFailed: boolean }> {
  // loadProductSalesMapFresh는 오류를 빈 맵으로 숨기므로, 편집 화면에서는 직접 읽어 오류를 드러낸다.
  const [{ data, error }, equipment] = await Promise.all([
    createClient()
      .from("cleaning_product_sales")
      .select("product_id, sales_url, sales_label")
      .or("product_id.like.supply-*,product_id.like.equipment-*"),
    listAdminEquipment().catch(() => null),
  ]);
  if (error || !data) throw new Error(error?.message ?? "no data");
  const saved = new Map(data.map((r) => [String(r.product_id), r]));
  const make = (id: string, name: string, group: AffiliateSlot["group"]): AffiliateSlot => ({
    id,
    name,
    group,
    salesUrl: String(saved.get(id)?.sales_url ?? ""),
    salesLabel: String(saved.get(id)?.sales_label ?? ""),
  });
  const slots = Object.entries(SUPPLY_SLOTS).map(([id, name]) => make(id, name, "supply"));
  const seen = new Set<string>();
  for (const e of equipment ?? []) {
    const id = equipmentSlotId(e.id);
    if (e.isDeleted || !isExtraSalesSlot(id)) continue;
    seen.add(id);
    slots.push(make(id, e.name, "equipment"));
  }
  // 목록에 없는 장비 ID로 저장된 링크도 정리할 수 있게 한다
  for (const id of saved.keys()) {
    if (id.startsWith("equipment-") && !seen.has(id) && isExtraSalesSlot(id)) slots.push(make(id, id, "equipment"));
  }
  return { slots, equipmentFailed: equipment === null };
}

export async function AffiliateSlotSection() {
  const loaded = await loadSlots().catch((e) => {
    console.error("[affiliate-slots] load failed", e instanceof Error ? e.message : e);
    return null;
  });
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">준비물·장비 구매 링크</h2>
        <p className="mt-1 text-sm text-slate-500">링크를 등록한 항목만 화면에 노출됩니다.</p>
      </div>
      {loaded?.equipmentFailed && <p className="text-sm text-amber-800">장비 목록을 불러오지 못했습니다.</p>}
      {loaded ? (
        <AffiliateSlotEditor slots={loaded.slots} />
      ) : (
        <p className="text-sm text-amber-800">저장된 링크를 불러오지 못했습니다. 새로고침해 주세요.</p>
      )}
    </section>
  );
}

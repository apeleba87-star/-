import AdminSectionTabs from "./AdminSectionTabs";

const TABS = [
  { href: "/admin/ads", label: "광고 슬롯" },
  { href: "/admin/subscriptions", label: "구독 관리" },
  { href: "/admin/subscription-config", label: "구독 금액" },
  { href: "/admin/ai-blog-billing", label: "AI 블로그 결제" },
  { href: "/admin/ai-blog", label: "AI 블로그 권한" },
  { href: "/admin/product-sales-clicks", label: "구매하기 클릭" },
];

export default function MonetizationSectionTabs() {
  return <AdminSectionTabs tabs={TABS} />;
}

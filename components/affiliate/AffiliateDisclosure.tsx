import {
  COUPANG_PARTNERS_DISCLOSURE,
  COUPANG_PARTNERS_SHORT_LABEL,
} from "@/lib/affiliate/coupang-disclosure";

type Variant = "banner" | "inline" | "compact";

type Props = {
  variant?: Variant;
  className?: string;
  /** 배너/인라인 외 짧은 라벨만 */
  label?: string;
};

function AdBadge({ className }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md bg-[#3182f6] px-1.5 py-0.5 text-[11px] font-extrabold leading-none text-white ${className ?? ""}`}
    >
      광고
    </span>
  );
}

/** 쿠팡 파트너스 대가성 고지 UI */
export default function AffiliateDisclosure({
  variant = "banner",
  className,
  label = COUPANG_PARTNERS_SHORT_LABEL,
}: Props) {
  if (variant === "compact") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#8b95a1] ${className ?? ""}`}
      >
        <AdBadge />
        <span>{label}</span>
      </span>
    );
  }

  if (variant === "inline") {
    return (
      <p
        role="note"
        className={`flex items-start gap-2 text-[12px] font-semibold leading-snug text-[#4e5968] ${className ?? ""}`}
      >
        <AdBadge className="mt-0.5" />
        <span>{COUPANG_PARTNERS_DISCLOSURE}</span>
      </p>
    );
  }

  return (
    <aside
      role="note"
      aria-label="광고 고지"
      className={`flex items-start gap-2.5 rounded-xl border border-[#e5e8eb] bg-[#f2f4f6] px-3 py-2.5 ${className ?? ""}`}
    >
      <AdBadge className="mt-0.5" />
      <p className="min-w-0 text-[13px] font-bold leading-snug text-[#191f28]">
        {COUPANG_PARTNERS_DISCLOSURE}
      </p>
    </aside>
  );
}

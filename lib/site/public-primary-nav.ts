import {
  Beaker,
  BookOpen,
  Droplets,
  Home,
  MessageCircleQuestion,
  PenLine,
  Wrench,
} from "lucide-react";
import { KNOWLEDGE_NAV, PRACTICE_NAV } from "@/lib/edu-blog/constants";

export type NavItem = {
  href: string;
  label: string;
  Icon: typeof Home;
  shortLabel?: string;
  adminOnly?: boolean;
};

export type NavSubItem = {
  href?: string;
  label: string;
  Icon: typeof Home;
  disabled?: boolean;
};

export type NavColumn = { title: string; items: NavSubItem[] };

export type NavGroup = {
  kind: "group";
  label: string;
  shortLabel?: string;
  Icon: typeof Home;
  items: NavSubItem[];
  adminOnly?: boolean;
};

export type NavMegaGroup = {
  kind: "mega";
  label: string;
  shortLabel?: string;
  Icon: typeof Home;
  columns: NavColumn[];
};

export type PrimaryNavLink = { kind: "link"; adminOnly?: boolean } & NavItem;

export type PrimaryNavEntry = PrimaryNavLink | NavGroup | NavMegaGroup;

/** @deprecated 실무 메뉴 제거 후에도 Header 호환용으로 유지 */
export type ClusteredPrimaryNavEntry =
  | PrimaryNavEntry
  | { kind: "siblingCluster"; items: PrimaryNavLink[] };

const LEGACY_SIBLING_LABELS = [KNOWLEDGE_NAV.label, PRACTICE_NAV.label] as const;

export function isKnowledgeOrPracticeLabel(label: string): boolean {
  return (LEGACY_SIBLING_LABELS as readonly string[]).includes(label);
}

export function knowledgePracticeHref(label: string): string | null {
  if (label === KNOWLEDGE_NAV.label || label === "블로그") return "/blog";
  if (label === PRACTICE_NAV.label) return PRACTICE_NAV.href;
  return null;
}

/** 링크만 있으면 그대로 통과. (구 형제 클러스터 로직 호환) */
export function clusterKnowledgePracticeLinks(
  items: PrimaryNavEntry[],
): ClusteredPrimaryNavEntry[] {
  return items;
}

/** 공개 메인 내비 — 허브·전용관 없이 평면 링크만. */
export function sanitizePrimaryNavItems(
  items: PrimaryNavEntry[],
): PrimaryNavEntry[] {
  return items.filter((entry) => {
    if (entry.kind !== "link") return false;
    if (entry.label === PRACTICE_NAV.label) return false;
    return true;
  });
}

/** @deprecated 구 assert — 더 이상 practice 형제를 강제하지 않음 */
export function assertKnowledgeAndPracticeAreSiblingLinks(
  _items: PrimaryNavEntry[],
): void {
  // no-op: 공개 내비에서 청소업 실무를 제거함
}

/**
 * 현장 실무자용 공개 메뉴.
 * 제품·장비·오염·블로그·질문 (+ AI 블로그 옆방). 허브·입찰 전용관 제외.
 */
export const PRIMARY_NAV_ITEMS: PrimaryNavEntry[] = sanitizePrimaryNavItems([
  { kind: "link", href: "/", label: "홈", Icon: Home },
  { kind: "link", href: "/products", label: "제품", Icon: Beaker },
  { kind: "link", href: "/equipment", label: "장비", Icon: Wrench },
  { kind: "link", href: "/pollution", label: "오염", Icon: Droplets },
  {
    kind: "link",
    href: "/blog",
    label: "블로그",
    shortLabel: "글",
    Icon: BookOpen,
  },
  {
    kind: "link",
    href: "/questions",
    label: "질문",
    Icon: MessageCircleQuestion,
  },
  {
    kind: "link",
    href: "/ai-blog",
    label: "AI 블로그",
    shortLabel: "AI블로그",
    Icon: PenLine,
  },
]);

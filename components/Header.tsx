"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Menu,
  X,
  Home,
  FileText,
  Shield,
  ChevronDown,
  UserRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase";
import { withAdminNavLabel } from "@/lib/admin-nav-label";
import HeaderAuth from "./HeaderAuth";
import NotificationBell from "./notifications/NotificationBell";
import {
  PRIMARY_NAV_ITEMS,
  clusterKnowledgePracticeLinks,
  knowledgePracticeHref,
  sanitizePrimaryNavItems,
  type NavGroup,
  type NavItem,
  type NavMegaGroup,
  type NavSubItem,
  type PrimaryNavEntry,
  type PrimaryNavLink,
} from "@/lib/site/public-primary-nav";

type MobileDrawerRow =
  | ({ kind: "link" } & NavItem)
  | { kind: "groupHeader"; label: string; Icon: typeof Home }
  | { kind: "subHeader"; label: string }
  | ({ kind: "groupItem" } & { href: string; label: string; Icon: typeof Home })
  | { kind: "disabledItem"; label: string; Icon: typeof Home };

const primaryNavItems: PrimaryNavEntry[] =
  sanitizePrimaryNavItems(PRIMARY_NAV_ITEMS);

/** 모바일 드로어 + 데스크톱 오른쪽 (관리자·편집자) */
const adminNavItems: NavItem[] = [
  { href: "/admin", label: "관리자 모드", shortLabel: "관리자", Icon: Shield, adminOnly: true },
  { href: "/admin/vault", label: "보관함", shortLabel: "보관함", Icon: FileText, adminOnly: true },
];

const iconBtnClass =
  "flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-600 hover:bg-white/60 hover:text-slate-900 touch-manipulation";

function NavDisabledMenuLabel({ label }: { label: string }) {
  return (
    <>
      <span>{label}</span>
      <span className="ml-1.5 shrink-0 text-xs font-normal text-slate-400">(준비중)</span>
    </>
  );
}

function NavLabel({ label, shortLabel }: { label: string; shortLabel?: string }) {
  if (!shortLabel || shortLabel === label) return <>{label}</>;
  return (
    <>
      <span className="2xl:hidden">{shortLabel}</span>
      <span className="hidden 2xl:inline">{label}</span>
    </>
  );
}

function navItemClass(active: boolean) {
  return `flex items-center gap-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-[0.8125rem] font-semibold xl:gap-1.5 xl:px-2.5 xl:text-sm ${
    active
      ? "bg-[#f2f4f6] text-[#191f28]"
      : "text-[#333d4b] hover:bg-[#f2f4f6] hover:text-[#191f28]"
  }`;
}

function NavTextLink({
  item,
  pathname,
}: {
  item: Pick<PrimaryNavLink, "href" | "label" | "Icon" | "shortLabel">;
  pathname: string;
}) {
  const isActive = navLinkActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      className="inline-flex shrink-0 cursor-pointer items-center"
      prefetch={shouldPrefetchNav(item.href)}
    >
      <motion.span
        className={navItemClass(isActive)}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.98 }}
      >
        <item.Icon className="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" />
        <NavLabel label={item.label} shortLabel={item.shortLabel} />
      </motion.span>
    </Link>
  );
}

function shouldPrefetchNav(href: string): boolean {
  const pathOnly = href.split("?")[0];
  return pathOnly !== "/blog" && pathOnly !== "/questions" && pathOnly !== "/tenders";
}

function navLinkActive(
  pathname: string,
  href: string,
) {
  const pathOnly = href.split("?")[0];
  if (pathOnly === "/") return pathname === "/";
  if (pathOnly === "/jobs") {
    return (
      pathname === "/jobs" ||
      (pathname.startsWith("/jobs/") && !pathname.startsWith("/jobs/public"))
    );
  }
  return pathname.startsWith(pathOnly);
}

function navSubItemActive(
  pathname: string,
  item: NavSubItem,
) {
  if (item.disabled || !item.href) return false;
  return navLinkActive(pathname, item.href);
}

function navEntryActive(
  pathname: string,
  entry: NavGroup | NavMegaGroup,
) {
  if (entry.kind === "group") {
    return entry.items.some((i) =>
      navSubItemActive(pathname, i),
    );
  }
  return entry.columns.some((col) =>
    col.items.some((i) => navSubItemActive(pathname, i)),
  );
}

function primaryNavForUser(items: PrimaryNavEntry[], isAdmin: boolean): PrimaryNavEntry[] {
  return items
    .map((entry) => {
      if (entry.kind === "link" && entry.adminOnly) {
        if (!isAdmin) return null;
        return { ...entry, label: withAdminNavLabel(entry.label) };
      }
      if (entry.kind === "group" && entry.adminOnly) {
        if (!isAdmin) return null;
        return { ...entry, label: withAdminNavLabel(entry.label) };
      }
      return entry;
    })
    .filter((entry): entry is PrimaryNavEntry => entry != null);
}

function adminNavForUser(items: NavItem[]): NavItem[] {
  return items.map((item) => ({
    ...item,
    label: withAdminNavLabel(item.label),
    shortLabel: item.shortLabel ? withAdminNavLabel(item.shortLabel) : undefined,
  }));
}

function primaryToMobileRows(entry: PrimaryNavEntry): MobileDrawerRow[] {
  if (entry.kind === "link") return [entry];
  if (entry.kind === "mega") {
    return [
      { kind: "groupHeader", label: entry.label, Icon: entry.Icon },
      ...entry.columns.flatMap((col) => [
        { kind: "subHeader" as const, label: col.title },
        ...col.items.map((item): MobileDrawerRow =>
          item.disabled || !item.href
            ? { kind: "disabledItem", label: item.label, Icon: item.Icon }
            : {
                kind: "groupItem",
                href: item.href,
                label: item.label,
                Icon: item.Icon,
              },
        ),
      ]),
    ];
  }
  return [
    { kind: "groupHeader", label: entry.label, Icon: entry.Icon },
    ...entry.items.map((item): MobileDrawerRow =>
      item.disabled || !item.href
        ? { kind: "disabledItem", label: item.label, Icon: item.Icon }
        : {
            kind: "groupItem",
            href: item.href,
            label: item.label,
            Icon: item.Icon,
          },
    ),
  ];
}

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showAdminNav, setShowAdminNav] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  /** 로그인 시 헤더·메뉴에 표시할 별명. null이면 비로그인 */
  const [accountLabel, setAccountLabel] = useState<string | null>(null);

  const visiblePrimaryNavItems = primaryNavForUser(primaryNavItems, isAdmin);
  const visibleAdminNavItems = adminNavForUser(adminNavItems);

  const mobileDrawerItems: MobileDrawerRow[] = [
    ...visiblePrimaryNavItems.flatMap(primaryToMobileRows),
    ...(showAdminNav
      ? visibleAdminNavItems.map(
          (item): MobileDrawerRow => ({ kind: "link", ...item }),
        )
      : []),
  ];

  useEffect(() => {
    if (menuOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const fetchProfileRole = useCallback(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const user = session?.user ?? null;
      setIsLoggedIn(!!user);
      if (!user) {
        setAccountLabel(null);
        setShowAdminNav(false);
        setIsAdmin(false);
        return;
      }
      const { data } = await supabase
        .from("profiles")
        .select("role, display_name")
        .eq("id", user.id)
        .single();
      const admin = data?.role === "admin";
      setIsAdmin(admin);
      setShowAdminNav(admin || data?.role === "editor");
      const name = (data?.display_name as string | null)?.trim();
      setAccountLabel(name || "마이페이지");
    });
  }, []);

  useEffect(() => {
    fetchProfileRole();
  }, [pathname, fetchProfileRole]);

  useEffect(() => {
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setIsLoggedIn(!!session?.user);
      if (event === "SIGNED_OUT" || !session?.user) {
        setAccountLabel(null);
        setShowAdminNav(false);
        setIsAdmin(false);
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        void fetchProfileRole();
      }
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        router.refresh();
      }
    });
    return () => subscription.unsubscribe();
  }, [router, fetchProfileRole]);

  useEffect(() => {
    const onFocus = () => fetchProfileRole();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [fetchProfileRole]);

  return (
    <>
      <motion.header
        className="fixed left-0 right-0 top-0 z-50 border-b border-[#e5e8eb] bg-white pt-[env(safe-area-inset-top)]"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        <div className="page-shell flex h-14 min-h-[56px] items-center justify-between gap-2 lg:grid lg:min-h-[56px] lg:h-auto lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-3 lg:py-1.5">
          <div className="flex min-w-0 shrink-0 items-center gap-2 justify-self-start">
            <Link
              href="/"
              className="flex min-h-[44px] min-w-0 items-center gap-1.5 touch-manipulation sm:gap-2"
            >
              <motion.span
                className="relative flex h-9 w-9 shrink-0 overflow-hidden rounded-[10px] lg:h-10 lg:w-10"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/cleanidex-icon.png"
                  alt=""
                  width={40}
                  height={40}
                  className="h-full w-full object-cover"
                  decoding="async"
                />
              </motion.span>
              <span className="hidden text-sm font-extrabold tracking-tight text-[#191f28] xs:inline xs:max-w-[10rem] xs:truncate sm:max-w-none sm:overflow-visible sm:whitespace-normal sm:text-base lg:text-lg">
                클린아이덱스
              </span>
            </Link>
          </div>

          <nav
            className="hidden min-w-0 w-full justify-center justify-self-stretch overflow-visible lg:flex"
            aria-label="메인 메뉴"
          >
            {/* 한 줄에 안 들어가면 다음 줄로 — nowrap 오버플로는 메뉴가 겹쳐 드롭다운처럼 보인다 */}
            <div className="flex w-full min-w-0 flex-wrap items-center justify-center gap-x-0.5 gap-y-1">
              {clusterKnowledgePracticeLinks(visiblePrimaryNavItems).map((entry) => {
                if (entry.kind === "siblingCluster") {
                  return (
                    <div
                      key={entry.items.map((item) => item.label).join("+")}
                      className="flex shrink-0 flex-nowrap items-center gap-x-0.5"
                      role="group"
                      aria-label="청소지식과 청소업 실무"
                    >
                      {entry.items.map((item) => (
                        <NavTextLink
                          key={`${item.label}:${item.href}`}
                          item={item}
                          pathname={pathname}
                        />
                      ))}
                    </div>
                  );
                }
                const forcedHref = knowledgePracticeHref(entry.label);
                if (forcedHref) {
                  return (
                    <NavTextLink
                      key={`${entry.label}:${forcedHref}`}
                      item={{
                        href: forcedHref,
                        label: entry.label,
                        Icon: entry.Icon,
                        shortLabel:
                          entry.kind === "link" ? entry.shortLabel : undefined,
                      }}
                      pathname={pathname}
                    />
                  );
                }
                if (entry.kind === "link") {
                  return (
                    <NavTextLink
                      key={`${entry.label}:${entry.href}`}
                      item={entry}
                      pathname={pathname}
                    />
                  );
                }
                const groupActive = navEntryActive(
                  pathname,
                  entry,
                );
                const isMega = entry.kind === "mega";
                return (
                  <div
                    key={entry.label}
                    className="group/item relative inline-flex shrink-0"
                  >
                    <div
                      className={`${navItemClass(groupActive)} cursor-default gap-0.5`}
                      role="presentation"
                    >
                      <entry.Icon className="h-3.5 w-3.5 shrink-0 xl:h-4 xl:w-4" />
                      <span>
                        <NavLabel
                          label={entry.label}
                          shortLabel={entry.shortLabel}
                        />
                      </span>
                      <ChevronDown
                        className="h-3 w-3 shrink-0 opacity-70 xl:h-3.5 xl:w-3.5"
                        aria-hidden
                      />
                    </div>
                    <div
                      className={`invisible absolute left-1/2 top-full z-[60] mt-1 hidden -translate-x-1/2 rounded-xl border border-slate-200/90 bg-white py-2 shadow-lg opacity-0 transition-[opacity,visibility] duration-150 group-hover/item:visible group-hover/item:flex group-hover/item:opacity-100 group-focus-within/item:visible group-focus-within/item:flex group-focus-within/item:opacity-100 ${
                        isMega
                          ? "min-w-[28rem] flex-row gap-0 px-0"
                          : "min-w-[11rem] flex-col py-1"
                      }`}
                      role="menu"
                      aria-label={entry.label}
                    >
                      {isMega
                        ? entry.columns.map((col) => (
                            <div
                              key={col.title}
                              className="min-w-[9.5rem] border-slate-100 px-3 first:border-r first:pr-4"
                            >
                              <p className="px-1 pb-1.5 pt-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-400">
                                {col.title}
                              </p>
                              <div className="flex flex-col">
                                {col.items
                                  .filter((sub) => !knowledgePracticeHref(sub.label))
                                  .map((sub) => {
                                  const subActive = navSubItemActive(
                                    pathname,
                                    sub,
                                  );
                                  const key =
                                    sub.href ??
                                    `${col.title}-${sub.label}-disabled`;
                                  if (sub.disabled || !sub.href) {
                                    return (
                                      <span
                                        key={key}
                                        role="menuitem"
                                        aria-disabled="true"
                                        className="pointer-events-none flex cursor-not-allowed flex-wrap items-center gap-x-0 gap-y-0.5 px-3 py-2 text-sm font-medium text-slate-400"
                                      >
                                        <sub.Icon className="h-4 w-4 shrink-0 text-slate-300" />
                                        {sub.disabled ? (
                                          <NavDisabledMenuLabel label={sub.label} />
                                        ) : (
                                          sub.label
                                        )}
                                      </span>
                                    );
                                  }
                                  return (
                                    <Link
                                      key={key}
                                      href={sub.href}
                                      prefetch={shouldPrefetchNav(sub.href)}
                                      role="menuitem"
                                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${
                                        subActive
                                          ? "bg-[#f2f4f6] text-[#191f28]"
                                          : "text-[#333d4b] hover:bg-[#f2f4f6]"
                                      }`}
                                    >
                                      <sub.Icon className="h-4 w-4 shrink-0 text-[#8b95a1]" />
                                      {sub.label}
                                    </Link>
                                  );
                                })}
                              </div>
                            </div>
                          ))
                        : entry.items
                            .filter((sub) => !knowledgePracticeHref(sub.label))
                            .map((sub) => {
                            const subActive = navSubItemActive(
                              pathname,
                              sub,
                            );
                            const key =
                              sub.href ??
                              `${entry.label}-${sub.label}-disabled`;
                            if (sub.disabled || !sub.href) {
                              return (
                                <span
                                  key={key}
                                  role="menuitem"
                                  aria-disabled="true"
                                  className="pointer-events-none flex cursor-not-allowed flex-wrap items-center gap-x-0 gap-y-0.5 px-3 py-2 text-sm font-medium text-slate-400"
                                >
                                  <sub.Icon className="h-4 w-4 shrink-0 text-slate-300" />
                                  {sub.disabled ? (
                                    <NavDisabledMenuLabel label={sub.label} />
                                  ) : (
                                    sub.label
                                  )}
                                </span>
                              );
                            }
                            return (
                              <Link
                                key={key}
                                href={sub.href}
                                prefetch={shouldPrefetchNav(sub.href)}
                                role="menuitem"
                                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${
                                  subActive
                                    ? "bg-[#f2f4f6] text-[#191f28]"
                                    : "text-[#333d4b] hover:bg-[#f2f4f6]"
                                }`}
                              >
                        <sub.Icon className="h-4 w-4 shrink-0 text-[#8b95a1]" />
                        {sub.label}
                      </Link>
                    );
                  })}
                    </div>
                  </div>
                );
              })}
            </div>
          </nav>

          <div className="flex shrink-0 items-center justify-end justify-self-end gap-1 sm:gap-1.5 lg:pl-2">
            <NotificationBell isLoggedIn={isLoggedIn} />
            {showAdminNav ? (
              <div className="hidden items-center gap-0.5 border-r border-slate-200/80 pr-2 lg:flex">
                {visibleAdminNavItems.map((item) => {
                  const isActive = navLinkActive(
                    pathname,
                    item.href,
                  );
                  const label = item.shortLabel ?? item.label;
                  return (
                    <Link key={item.href} href={item.href} prefetch={true} className="shrink-0">
                      <motion.span
                        className={`flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium xl:px-2.5 xl:text-[0.8125rem] ${
                          isActive
                            ? "bg-slate-200/90 text-slate-900"
                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        }`}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        <item.Icon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                        {label}
                      </motion.span>
                    </Link>
                  );
                })}
              </div>
            ) : null}
            <span className="hidden min-h-[44px] shrink-0 items-center md:flex">
              <motion.span className="contents" whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.98 }}>
                <HeaderAuth
                  label={accountLabel}
                  onSignedOut={() => {
                    setAccountLabel(null);
                    setIsLoggedIn(false);
                    setShowAdminNav(false);
                    setIsAdmin(false);
                  }}
                />
              </motion.span>
            </span>
            {isLoggedIn ? (
              <Link
                href="/mypage"
                className={`${iconBtnClass} md:hidden`}
                aria-label="마이페이지"
                title="마이페이지"
              >
                <UserRound className="h-5 w-5" />
              </Link>
            ) : null}
            <motion.button
              type="button"
              className={`${iconBtnClass} md:hidden`}
              whileTap={{ scale: 0.98 }}
              aria-label="메뉴 열기"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="h-6 w-6" />
            </motion.button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="메뉴"
              className="fixed right-0 top-0 z-[70] flex h-full w-[min(100%,360px)] max-w-full flex-col border-l border-[#e5e8eb] bg-white pt-[env(safe-area-inset-top,0px)] shadow-2xl md:hidden"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
            >
              <div className="flex min-h-[56px] items-center justify-between border-b border-slate-200/80 px-4">
                <span className="font-bold text-slate-800">메뉴</span>
                <motion.button
                  type="button"
                  className={`${iconBtnClass}`}
                  onClick={() => setMenuOpen(false)}
                  aria-label="메뉴 닫기"
                  whileTap={{ scale: 0.98 }}
                >
                  <X className="h-6 w-6" />
                </motion.button>
              </div>
              <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-4" aria-label="모바일 메뉴">
                {mobileDrawerItems.map((item, idx) => {
                  if (item.kind === "groupHeader") {
                    return (
                      <div
                        key={`head-${item.label}-${idx}`}
                        className="flex min-h-[40px] items-center gap-2 px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        <item.Icon className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                        {item.label}
                      </div>
                    );
                  }
                  if (item.kind === "subHeader") {
                    return (
                      <div
                        key={`sub-${item.label}-${idx}`}
                        className="min-h-[36px] px-4 pb-0.5 pl-8 pt-2 text-[0.6875rem] font-semibold uppercase tracking-wide text-slate-400"
                      >
                        {item.label}
                      </div>
                    );
                  }
                  if (item.kind === "disabledItem") {
                    return (
                      <div
                        key={`dis-${item.label}-${idx}`}
                        className="pointer-events-none flex min-h-[48px] cursor-not-allowed flex-wrap items-center gap-x-1 gap-y-0.5 rounded-xl py-3 pl-10 pr-4 text-slate-400"
                        aria-disabled="true"
                      >
                        <item.Icon className="h-5 w-5 shrink-0 text-slate-300" aria-hidden />
                        <span className="flex flex-wrap items-baseline gap-x-1 font-medium">
                          <NavDisabledMenuLabel label={item.label} />
                        </span>
                      </div>
                    );
                  }
                  const isActive = navLinkActive(
                    pathname,
                    item.href,
                  );
                  const padClass =
                    item.kind === "groupItem" ? "pl-10" : "px-4";
                  return (
                    <Link
                      key={`${item.href}-${idx}`}
                      href={item.href}
                      prefetch={shouldPrefetchNav(item.href)}
                      className={`flex min-h-[48px] items-center gap-3 rounded-xl py-3 touch-manipulation ${padClass} ${
                        isActive
                          ? "bg-[#f2f4f6] text-[#191f28]"
                          : "text-[#333d4b] hover:bg-[#f9fafb] active:bg-[#f2f4f6]"
                      }`}
                      onClick={() => setMenuOpen(false)}
                    >
                      <item.Icon className={`h-5 w-5 shrink-0 ${isActive ? "text-[#191f28]" : "text-[#8b95a1]"}`} />
                      <span className="font-semibold">{item.label}</span>
                    </Link>
                  );
                })}

                <div className="mt-4 border-t border-[#e5e8eb] pt-3">
                  <div className="flex min-h-[40px] items-center gap-2 px-4 pb-1 text-xs font-semibold uppercase tracking-wide text-[#8b95a1]">
                    <UserRound className="h-4 w-4 shrink-0 text-[#b0b8c1]" aria-hidden />
                    계정
                  </div>
                  {isLoggedIn ? (
                    <>
                      <Link
                        href="/mypage"
                        prefetch={true}
                        className={`flex min-h-[48px] items-center gap-3 rounded-xl px-4 py-3 touch-manipulation ${
                          pathname.startsWith("/mypage")
                            ? "bg-[#f2f4f6] text-[#191f28]"
                            : "text-[#333d4b] hover:bg-[#f9fafb] active:bg-[#f2f4f6]"
                        }`}
                        onClick={() => setMenuOpen(false)}
                      >
                        <UserRound
                          className={`h-5 w-5 shrink-0 ${
                            pathname.startsWith("/mypage") ? "text-[#191f28]" : "text-[#8b95a1]"
                          }`}
                        />
                        <span className="font-semibold">마이페이지</span>
                      </Link>
                      <Link
                        href="/notifications"
                        className="flex min-h-[48px] items-center gap-3 rounded-xl px-4 py-3 text-slate-700 hover:bg-slate-100/80 active:bg-slate-200/80"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Bell className="h-5 w-5 shrink-0 text-slate-500" />
                        <span className="font-medium">알림</span>
                      </Link>
                    </>
                  ) : (
                    <Link
                      href="/login"
                      className="flex min-h-[48px] items-center gap-3 rounded-xl px-4 py-3 text-slate-700 hover:bg-slate-100/80 active:bg-slate-200/80"
                      onClick={() => setMenuOpen(false)}
                    >
                      <UserRound className="h-5 w-5 shrink-0 text-slate-500" />
                      <span className="font-medium">로그인</span>
                    </Link>
                  )}
                </div>
              </nav>
              <div className="border-t border-slate-200/80 p-4">
                <div className="flex min-h-[44px] items-center">
                  <HeaderAuth
                    label={accountLabel}
                    onSignedOut={() => {
                      setAccountLabel(null);
                      setIsLoggedIn(false);
                      setShowAdminNav(false);
                      setIsAdmin(false);
                      setMenuOpen(false);
                    }}
                  />
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

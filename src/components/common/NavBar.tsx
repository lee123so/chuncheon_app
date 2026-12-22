"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { MouseEvent } from "react";
import {
  BookOpenIcon,
  CalendarDaysIcon,
  CheckCircleIcon,
  HomeIcon,
  LightBulbIcon,
  MegaphoneIcon,
  PencilSquareIcon,
  PhotoIcon,
  SparklesIcon,
  TruckIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import {
  CalendarDaysIcon as CalendarDaysSolidIcon,
  CheckCircleIcon as CheckCircleSolidIcon,
  HomeIcon as HomeSolidIcon,
  SparklesIcon as SparklesSolidIcon,
  UserCircleIcon as UserCircleSolidIcon,
} from "@heroicons/react/24/solid";

import { Logo } from "../../config/icons";

import { haptic } from "@/lib/native";

/**
 * 하단 탭. 한눈에 들어오도록 자주 쓰는 다섯 개만 둔다.
 * 나머지 화면은 홈의 바로가기 메뉴(quickMenu)에서 들어간다.
 */
const navItems = [
  { href: "/home", label: "홈", Icon: HomeIcon, ActiveIcon: HomeSolidIcon },
  {
    href: "/schedule",
    label: "일정",
    Icon: CalendarDaysIcon,
    ActiveIcon: CalendarDaysSolidIcon,
  },
  {
    href: "/attendance",
    label: "출석",
    Icon: CheckCircleIcon,
    ActiveIcon: CheckCircleSolidIcon,
  },
  {
    href: "/bible",
    label: "만나",
    Icon: SparklesIcon,
    ActiveIcon: SparklesSolidIcon,
  },
  {
    href: "/profile",
    label: "내정보",
    Icon: UserCircleIcon,
    ActiveIcon: UserCircleSolidIcon,
  },
];

// 데스크톱 사이드바에만 추가로 보여 주는 메뉴
const extraItems = [
  { href: "/carpool", label: "차량", Icon: TruckIcon },
  { href: "/bible/read", label: "성경 읽기", Icon: BookOpenIcon },
  { href: "/notice", label: "공지사항", Icon: MegaphoneIcon },
  { href: "/board", label: "사진 게시판", Icon: PhotoIcon },
  { href: "/notes", label: "필기 노트", Icon: PencilSquareIcon },
  { href: "/suggestion", label: "건의사항", Icon: LightBulbIcon },
];

const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

export default function BottomNav() {
  const pathname = usePathname();

  // 탭을 누르면 짧게 진동하고, 지금 보고 있는 탭을 다시 누르면 맨 위로 올린다. (앱과 같은 동작)
  const onTabClick = (event: MouseEvent, href: string) => {
    haptic(6);
    if (pathname === href) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <>
      {/* 휴대폰 · 태블릿: 하단 탭 */}
      <div
        className="lg:hidden"
        style={{ height: `calc(env(safe-area-inset-bottom) + 4.2rem)` }}
      >
        <nav
          className="fixed inset-x-0 bottom-0 z-40 select-none border-t border-black/[0.06] bg-white/85 backdrop-blur-xl backdrop-saturate-150 dark:border-white/10 dark:bg-[#1C1C1E]/85"
          style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        >
          <ul className="mx-auto flex h-[60px] w-full max-w-md items-center justify-between px-2 md:max-w-xl">
            {navItems.map((item) => {
              const active = isActive(pathname, item.href);
              const TabIcon = active ? item.ActiveIcon : item.Icon;

              return (
                <li key={item.href} className="flex-1 text-center">
                  <Link
                    aria-current={active ? "page" : undefined}
                    className="app-pressable flex flex-col items-center gap-[3px] py-1"
                    draggable={false}
                    href={item.href}
                    onClick={(e) => onTabClick(e, item.href)}
                  >
                    <span
                      className={clsx(
                        "transition-colors",
                        active
                          ? "text-primary dark:text-white"
                          : "text-[#8B95A1] dark:text-[#8E8E93]",
                      )}
                    >
                      <TabIcon className="size-6" />
                    </span>
                    <span
                      className={clsx(
                        "text-[11px] tracking-tight",
                        active
                          ? "font-bold text-primary dark:text-white"
                          : "font-medium text-[#8B95A1] dark:text-[#8E8E93]",
                      )}
                    >
                      {item.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* 데스크톱: 왼쪽 사이드바 */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-black/[0.06] bg-content1 px-4 py-8 dark:border-white/10 lg:flex">
        <Link
          className="flex items-center gap-2 px-3 pb-8 text-foreground"
          href="/home"
        >
          <Logo height={28} width={28} />
          <span className="text-[17px] font-bold tracking-tight">춘천교회 청년회</span>
        </Link>
        <ul className="flex flex-col gap-1">
          {[...navItems, ...extraItems].map((item, i, all) => {
            // /bible/read 에서는 "만나"가 아니라 "성경 읽기"만 켠다.
            const active =
              isActive(pathname, item.href) &&
              !all.some(
                (other) =>
                  other.href.length > item.href.length &&
                  isActive(pathname, other.href),
              );

            return (
              <li
                key={item.href}
                className={clsx(
                  i === navItems.length &&
                    "mt-3 border-t border-divider pt-3",
                )}
              >
                <Link
                  className={clsx(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                    active
                      ? "bg-primary/10 font-bold text-primary dark:bg-white/10 dark:text-white"
                      : "text-default-500 hover:bg-content2 dark:hover:bg-white/5",
                  )}
                  href={item.href}
                >
                  <item.Icon className="size-6" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </aside>
    </>
  );
}

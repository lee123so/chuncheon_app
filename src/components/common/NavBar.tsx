"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { MouseEvent } from "react";
import {
  BookOpenIcon,
  MegaphoneIcon,
  PencilSquareIcon,
  PhotoIcon,
} from "@heroicons/react/24/outline";
import { LightBulbIcon } from "@heroicons/react/24/solid";

import {
  BookIcon,
  CalenderIcon,
  CarIcon,
  CheckIcon,
  HomeIcon,
  Logo,
  UserIcon,
} from "../../config/icons";

import { haptic } from "@/lib/native";

const navItems = [
  { href: "/home", icon: <HomeIcon />, label: "홈" },
  { href: "/schedule", icon: <CalenderIcon />, label: "일정" },
  { href: "/carpool", icon: <CarIcon />, label: "차량" },
  { href: "/attendance", icon: <CheckIcon />, label: "출석" },
  { href: "/bible", icon: <BookIcon />, label: "만나" },
  {
    href: "/suggestion",
    icon: <LightBulbIcon className="size-6" />,
    label: "건의",
  },
  { href: "/profile", icon: <UserIcon />, label: "내정보" },
];

// 데스크톱 사이드바에만 추가로 보여 주는 메뉴
const extraItems = [
  {
    href: "/bible/read",
    icon: <BookOpenIcon className="size-6" />,
    label: "성경 읽기",
  },
  {
    href: "/notice",
    icon: <MegaphoneIcon className="size-6" />,
    label: "공지사항",
  },
  {
    href: "/board",
    icon: <PhotoIcon className="size-6" />,
    label: "사진 게시판",
  },
  {
    href: "/notes",
    icon: <PencilSquareIcon className="size-6" />,
    label: "필기 노트",
  },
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

              return (
                <li key={item.href} className="flex-1 text-center">
                  <Link
                    className="app-pressable flex flex-col items-center gap-[3px] py-1"
                    draggable={false}
                    href={item.href}
                    onClick={(e) => onTabClick(e, item.href)}
                  >
                    <span
                      className={clsx(
                        "text-lg transition-colors",
                        active
                          ? "text-primary dark:text-white"
                          : "text-[#B0B8C1] dark:text-[#636366]",
                      )}
                    >
                      {item.icon}
                    </span>
                    <span
                      className={clsx(
                        "text-[11px] font-medium tracking-tight",
                        active
                          ? "text-primary dark:text-white"
                          : "text-[#8B95A1] dark:text-[#8E8E93]",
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
                  <span className="flex size-6 items-center justify-center">
                    {item.icon}
                  </span>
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

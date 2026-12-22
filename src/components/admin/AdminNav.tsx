"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";

import { ADMIN_MENU_GROUP_LIST } from "@/components/admin/adminMenu";

const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

const getGroupKey = (pathname: string) =>
  ADMIN_MENU_GROUP_LIST.find((group) =>
    group.menuList.some((menu) => isActive(pathname, menu.href)),
  )?.key ?? "";

const getTabClass = (isSelected: boolean) =>
  clsx(
    "block w-full rounded-xl py-2 text-center text-sm transition-colors",
    isSelected
      ? "bg-content1 font-semibold text-primary shadow-small"
      : "text-default-600",
  );

/**
 * 관리자 메뉴. 윗줄에서 묶음을 누르면 아랫줄에 그 안의 메뉴가 펼쳐진다.
 * 휴대폰에서도 옆으로 밀지 않고 한눈에 보이게 줄을 바꾼다.
 */
export default function AdminNav() {
  const pathname = usePathname();
  const [openKey, setOpenKey] = useState(() => getGroupKey(pathname));
  const openGroup = ADMIN_MENU_GROUP_LIST.find(
    (group) => group.key === openKey,
  );

  // 다른 화면으로 옮기면 그 화면이 든 묶음을 펼친다.
  useEffect(() => setOpenKey(getGroupKey(pathname)), [pathname]);

  return (
    <nav aria-label="관리자 메뉴" className="mb-5 flex flex-col gap-2">
      <ul className="grid grid-cols-5 gap-1 rounded-2xl bg-default-100 p-1 md:max-w-xl">
        <li>
          <Link
            aria-current={pathname === "/admin" ? "page" : undefined}
            className={getTabClass(!openKey)}
            href="/admin"
            onClick={() => setOpenKey("")}
          >
            대시보드
          </Link>
        </li>
        {ADMIN_MENU_GROUP_LIST.map((group) => (
          <li key={group.key}>
            <button
              aria-expanded={openKey === group.key}
              className={getTabClass(openKey === group.key)}
              type="button"
              onClick={() => setOpenKey(group.key)}
            >
              {group.label}
            </button>
          </li>
        ))}
      </ul>
      {openGroup && (
        <ul
          aria-label={`${openGroup.label} 메뉴`}
          className="flex flex-wrap gap-1.5"
        >
          {openGroup.menuList.map((menu) => {
            const isCurrent = isActive(pathname, menu.href);

            return (
              <li key={menu.href}>
                <Link
                  aria-current={isCurrent ? "page" : undefined}
                  className={clsx(
                    "block rounded-full px-3.5 py-1.5 text-sm transition-colors",
                    isCurrent
                      ? "bg-primary font-semibold text-white"
                      : "bg-content1 text-default-600 shadow-small hover:bg-content2",
                  )}
                  href={menu.href}
                >
                  {menu.label}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}

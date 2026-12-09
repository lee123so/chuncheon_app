"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

import AdminGate from "@/components/admin/AdminGate";
import { ADMIN_MENU_LIST } from "@/components/admin/adminMenu";

const isActive = (pathname: string, href: string) =>
  href === "/admin"
    ? pathname === "/admin"
    : pathname === href || pathname.startsWith(`${href}/`);

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <AdminGate>
      <nav
        aria-label="관리자 메뉴"
        className="-mx-4 mb-4 overflow-x-auto border-b border-gray-100 px-4 dark:border-slate-800 md:-mx-8 md:px-8 lg:mx-0 lg:px-0"
      >
        <ul className="flex min-w-max gap-1 pb-2">
          {ADMIN_MENU_LIST.map((menu) => (
            <li key={menu.href}>
              <Link
                className={clsx(
                  "block rounded-full px-3 py-1.5 text-sm transition-colors",
                  isActive(pathname, menu.href)
                    ? "bg-[#005197] font-semibold text-white"
                    : "text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-slate-800",
                )}
                href={menu.href}
              >
                {menu.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </AdminGate>
  );
}

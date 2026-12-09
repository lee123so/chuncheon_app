"use client";

import { Navbar, NavbarContent, NavbarItem } from "@heroui/react";
// import { HomeIcon, CalendarIcon, CheckIcon, BookOpenIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";

import {
  BookIcon,
  CalenderIcon,
  CarIcon,
  CheckIcon,
  HomeIcon,
  UserIcon,
} from "../../config/icons";

const navItems = [
  { href: "/home", icon: <HomeIcon />, label: "홈" },
  { href: "/schedule", icon: <CalenderIcon />, label: "일정" },
  { href: "/carpool", icon: <CarIcon />, label: "차량" },
  { href: "/attendance", icon: <CheckIcon />, label: "출석" },
  { href: "/bible", icon: <BookIcon />, label: "묵상" },
  { href: "/profile", icon: <UserIcon />, label: "내정보" },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <div style={{ height: `calc(env(safe-area-inset-bottom) + 4.2rem)` }}>
      <Navbar
        className="fixed bottom-0 max-w-md  left-0 w-full bg-white border-t shadow-lg"
        position="static"
      >
        <NavbarContent className="flex justify-between w-full px-2">
          {navItems.map((item) => (
            <NavbarItem key={item.href} className="flex-1 text-center">
              <Link
                className="flex flex-col gap-1 items-center text-gray-500"
                href={item.href}
              >
                <span
                  className={clsx(
                    "text-lg",
                    pathname === item.href ? "text-blue-500" : "text-gray-400",
                  )}
                >
                  {item.icon}
                </span>
                <span
                  className={clsx(
                    "text-xs",
                    pathname === item.href
                      ? "font-bold text-blue-500"
                      : "text-gray-400",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            </NavbarItem>
          ))}
        </NavbarContent>
      </Navbar>
    </div>
  );
}

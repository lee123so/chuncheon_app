"use client";

import Link from "next/link";
import { Card, CardBody } from "@heroui/react";

import AdminGate from "@/components/admin/AdminGate";
import PageHeader from "@/components/common/PageHeader";
import Section from "@/components/ui/Section";
import { RightArrowIcon } from "@/config/icons";

const ADMIN_MENU_LIST = [
  {
    href: "/admin/carpool",
    label: "카풀 매칭",
    description: "차량이 있는 회원에게 탈 사람을 배정하고 게시해요.",
  },
];

export default function AdminPage() {
  return (
    <AdminGate>
      <PageHeader description="청년회 임원용 화면이에요." title="관리자" />
      <Section>
        <div className="flex flex-col gap-2">
          {ADMIN_MENU_LIST.map((menu) => (
            <Link key={menu.href} href={menu.href}>
              <Card isPressable className="w-full">
                <CardBody className="flex flex-row items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-50">
                      {menu.label}
                    </p>
                    <span className="text-xs font-light text-color_text_highlight">
                      {menu.description}
                    </span>
                  </div>
                  <RightArrowIcon />
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      </Section>
    </AdminGate>
  );
}

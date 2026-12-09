"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, Card, CardBody } from "@heroui/react";

import { checkIsAdminApi, isAdminConnected } from "@/apis/adminApi";
import { getSession } from "@/apis/memberApi";
import PageHeader from "@/components/common/PageHeader";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import Section from "@/components/ui/Section";
import { RightArrowIcon } from "@/config/icons";
import { profile } from "@/data/sample";

const menus = [
  { label: "로그인", href: "/auth/login" },
  { label: "회원가입", href: "/auth/registration" },
];

export default function ProfilePage() {
  // 임원(관리자) 계정이면 관리자 화면 바로가기를 보여 준다.
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!isAdminConnected) {
      setIsAdmin(true);

      return;
    }
    if (getSession()) checkIsAdminApi().then(setIsAdmin);
  }, []);
  const stats = [
    { label: "출석률", value: `${profile.stats.attendanceRate}%` },
    { label: "묵상", value: `${profile.stats.meditationCount}회` },
    { label: "만나 랭킹", value: `${profile.stats.rank}위` },
  ];

  return (
    <div>
      <PageHeader title="내 정보" />

      <div className="md:grid md:grid-cols-2 md:gap-x-6 lg:gap-x-8">
        <div>
          <Section>
            <Card className="w-full">
              <CardBody className="flex flex-row items-center gap-4">
                <Avatar
                  className="shrink-0"
                  color="primary"
                  getInitials={(name) => name.slice(-2)}
                  name={profile.name}
                  size="lg"
                />
                <div>
                  <p className="text-lg font-bold text-gray-800 dark:text-gray-50">
                    {profile.name} {profile.title}
                  </p>
                  <span className="text-xs font-light text-color_text_highlight">
                    {profile.department} · {profile.joinedAt.replace("-", ".")}
                    부터 함께해요
                  </span>
                </div>
              </CardBody>
            </Card>
          </Section>

          <Section>
            <div className="flex gap-3">
              {stats.map((s) => (
                <Card key={s.label} className="w-full">
                  <CardBody className="flex flex-col items-center gap-1">
                    <span className="text-xs text-color_text_highlight">
                      {s.label}
                    </span>
                    <span className="text-lg font-bold text-[#005197] dark:text-color_light">
                      {s.value}
                    </span>
                  </CardBody>
                </Card>
              ))}
            </div>
          </Section>
        </div>
        <div>
          <Section>
            <p className="py-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
              설정
            </p>
            <Card className="w-full">
              <CardBody className="flex flex-row items-center justify-between">
                <div>
                  <p className="text-sm text-gray-800 dark:text-gray-50">
                    다크 모드
                  </p>
                  <span className="text-xs font-light text-color_text_highlight">
                    끄면 라이트 모드로 바뀌어요.
                  </span>
                </div>
                <ThemeSwitcher />
              </CardBody>
            </Card>
          </Section>

          <Section>
            <p className="py-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
              계정
            </p>
            <Card className="w-full">
              <CardBody className="py-1">
                <ul className="flex flex-col divide-y divide-gray-100 dark:divide-slate-800">
                  {[
                    ...menus,
                    ...(isAdmin
                      ? [{ label: "관리자 화면", href: "/admin" }]
                      : []),
                  ].map((m) => (
                    <li key={m.href}>
                      <Link
                        className="flex items-center justify-between py-3 text-sm text-gray-800 dark:text-gray-50"
                        href={m.href}
                      >
                        {m.label}
                        <span className="text-gray-300">
                          <RightArrowIcon />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          </Section>
        </div>
      </div>
    </div>
  );
}

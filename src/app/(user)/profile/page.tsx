"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, Card, CardBody } from "@heroui/react";

import {
  MyProfile,
  fetchMyProfileApi,
  logout,
  refreshMyRoleApi,
} from "@/apis/memberApi";
import { fetchMyAttendanceApi, getAttendanceRate } from "@/apis/attendanceApi";
import { MyMannaStats, fetchMyMannaStatsApi } from "@/apis/mannaApi";
import {
  MemberSession,
  getSession,
  onSessionChange,
} from "@/apis/supabaseAuth";

import PageHeader from "@/components/common/PageHeader";
import KakaoLinkRow from "@/components/login/KakaoLinkRow";
import PushSettingCard from "@/components/PushSettingCard";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import Section from "@/components/ui/Section";
import { RightArrowIcon } from "@/config/icons";
import { useChannelList } from "@/apis/departmentApi";

const guestMenus = [
  { label: "로그인", href: "/auth/login" },
  { label: "회원가입", href: "/auth/registration" },
];

export default function ProfilePage() {
  const [session, setSessionState] = useState<MemberSession | null>(null);
  const [mannaStats, setMannaStats] = useState<MyMannaStats | null>(null);
  const [myProfile, setMyProfile] = useState<MyProfile | null>(null);
  const [attendanceRate, setAttendanceRate] = useState<number | null>(null);
  const { channelList } = useChannelList();

  useEffect(() => {
    fetchMyMannaStatsApi()
      .then(setMannaStats)
      .catch(() => setMannaStats(null));
    fetchMyProfileApi()
      .then(setMyProfile)
      .catch(() => setMyProfile(null));
    fetchMyAttendanceApi()
      .then(({ recordList }) => setAttendanceRate(getAttendanceRate(recordList)))
      .catch(() => setAttendanceRate(null));
  }, [session?.userId]);

  useEffect(() => {
    const sync = () => setSessionState(getSession());

    sync();
    // 관리자로 지정된 직후에도 바로 반영되도록 역할을 한 번 다시 확인한다.
    refreshMyRoleApi().then(sync);

    return onSessionChange(sync);
  }, []);

  const menus = session
    ? session.isAdmin
      ? [{ label: "관리자 화면", href: "/admin" }]
      : []
    : guestMenus;
  const displayName = myProfile?.name || session?.name || "";
  const departmentName =
    channelList.find((channel) => channel.id === myProfile?.departmentId)
      ?.name ?? "부서 배정 전";
  const joinedAt = myProfile?.joinedAt
    ? `${new Date(myProfile.joinedAt).getFullYear()}.${String(
        new Date(myProfile.joinedAt).getMonth() + 1,
      ).padStart(2, "0")}부터 함께해요`
    : "";

  const stats = [
    {
      label: "출석률",
      value: attendanceRate === null ? "-" : `${attendanceRate}%`,
    },
    { label: "만나", value: `${mannaStats?.count ?? 0}회` },
    {
      label: "만나 랭킹",
      value: mannaStats?.rank ? `${mannaStats.rank}위` : "-",
    },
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
                  name={displayName}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-bold text-gray-800 dark:text-gray-50">
                    {displayName} {myProfile?.title}
                  </p>
                  <span className="text-xs font-light text-color_text_highlight">
                    {[departmentName, joinedAt].filter(Boolean).join(" · ")}
                  </span>
                </div>
                {session && (
                  <Link
                    className="shrink-0 rounded-full bg-primary/10 px-4 py-2 text-sm font-semibold text-primary dark:bg-white/10 dark:text-white"
                    href="/profile/edit"
                  >
                    수정
                  </Link>
                )}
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
            <p className="py-2 app-group-label">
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
            <div className="mt-3">
              <PushSettingCard />
            </div>
          </Section>

          <Section>
            <p className="py-2 app-group-label">
              계정
            </p>
            <Card className="w-full">
              <CardBody className="py-1">
                <ul className="flex flex-col divide-y divide-gray-100 dark:divide-white/10">
                  {menus.map((m) => (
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
                  {session && <KakaoLinkRow />}
                  {session && (
                    <li className="flex items-center justify-between py-3 text-sm">
                      <span className="text-gray-500">
                        {session.email || "카카오 로그인"}
                        {session.isAdmin && " · 관리자"}
                      </span>
                      <button
                        className="text-color_error"
                        type="button"
                        onClick={() => logout()}
                      >
                        로그아웃
                      </button>
                    </li>
                  )}
                </ul>
              </CardBody>
            </Card>
          </Section>
        </div>
      </div>
    </div>
  );
}

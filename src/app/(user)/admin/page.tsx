"use client";

import Link from "next/link";
import { Card, CardBody } from "@heroui/react";

import {
  AdminDashboard,
  fetchAdminDashboardApi,
  formatDate,
} from "@/apis/adminApi";
import {
  AdminListState,
  AdminTitle,
  StatCard,
  useAdminData,
} from "@/components/admin/AdminUi";
import AdminTodoCard from "@/components/admin/AdminTodoCard";
import { ADMIN_MENU_GROUP_LIST } from "@/components/admin/adminMenu";
import { RightArrowIcon } from "@/config/icons";

export default function AdminDashboardPage() {
  const { data, isLoading, errorMessage } = useAdminData<AdminDashboard | null>(
    fetchAdminDashboardApi,
    null,
  );

  const statList = data
    ? [
        {
          label: "전체 회원",
          value: `${data.member_count}명`,
          hint: `임원 ${data.admin_count}명 · 최근 30일 신규 ${data.new_member_count}명`,
        },
        {
          label: "차량 보유",
          value: `${data.car_owner_count}명`,
          hint: "카풀 운전 가능",
        },
        {
          label: "이번 달 구원생일",
          value: `${data.salvation_this_month}명`,
        },
        { label: "기혼", value: `${data.married_count}명` },
        {
          label: "다가오는 일정",
          value: `${data.upcoming_event_count}개`,
          hint: "앞으로 30일",
        },
        { label: "공지사항", value: `${data.notice_count}개` },
        {
          label: "기도부탁",
          value: `${data.prayer_week_count}개`,
          hint: "최근 7일",
        },
        {
          label: "부서 채널 글",
          value: `${data.channel_post_week_count}개`,
          hint: "최근 7일",
        },
        {
          label: "사진첩",
          value: `${data.photo_count}장`,
          hint: `앨범 ${data.album_count}개`,
        },
        {
          label: "최근 출석",
          value: data.latest_session
            ? `${data.latest_session.attended}명`
            : "-",
          hint: data.latest_session
            ? `${formatDate(data.latest_session.session_date)} ${data.latest_session.title}`
            : "아직 출석 받은 모임이 없어요",
        },
        {
          label: "알림 받는 기기",
          value:
            data.push_subscriber_count === null
              ? "-"
              : `${data.push_subscriber_count}대`,
        },
      ]
    : [];

  return (
    <div className="pb-8">
      <AdminTitle
        description="청년회 임원용 화면이에요. 할 일과 현황을 한눈에 봐요."
        title="관리자 대시보드"
      />

      <AdminTodoCard />

      <AdminListState
        emptyText=""
        errorMessage={errorMessage}
        isEmpty={false}
        isLoading={isLoading}
      />

      {statList.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {statList.map((stat) => (
            <StatCard key={stat.label} {...stat} />
          ))}
        </div>
      )}

      {ADMIN_MENU_GROUP_LIST.map((group) => (
        <section key={group.key} className="pt-6">
          <h2 className="app-group-label pb-2">{group.label}</h2>
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
            {group.menuList.map((menu) => (
              <Link key={menu.href} href={menu.href}>
                <Card isPressable className="h-full w-full">
                  <CardBody className="flex flex-row items-center justify-between gap-2">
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
        </section>
      ))}
    </div>
  );
}

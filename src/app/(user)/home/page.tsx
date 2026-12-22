"use client";

import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import {
  BellIcon,
  BookOpenIcon,
  ChatBubbleLeftRightIcon,
  CheckBadgeIcon,
  HandRaisedIcon,
  LightBulbIcon,
  PencilSquareIcon,
  PhotoIcon,
  SparklesIcon,
  TruckIcon,
} from "@heroicons/react/24/solid";

import RankSlider from "@/components/RankingSlider";
import WeatherCard from "@/components/WeatherCard";
import VerseCard from "@/components/VerseCard";
import { Logo } from "@/config/icons";
import SubCard from "@/components/SubCard";
import CustomSlider from "@/components/CustomSlider";
import ImageCard from "@/components/ImageCard";
import Section from "@/components/ui/Section";
import SectionHeader from "@/components/ui/SectionHeader";
import { useChannelList } from "@/apis/departmentApi";
import NoticeListItem from "@/components/notice/NoticeListItem";
import { Notice, fetchNoticeListApi } from "@/apis/noticeApi";
import SalvationBirthdayCard from "@/components/SalvationBirthdayCard";
import { fetchAlbumListApi, getRelativeTime } from "@/apis/boardApi";
import { fetchMyProfileApi, getSession } from "@/apis/memberApi";
import { fetchMyAttendanceApi, getTodayKey } from "@/apis/attendanceApi";
import { fetchNextScheduleApi } from "@/apis/scheduleApi";
import { MannaRank, fetchMannaRankingApi } from "@/apis/mannaApi";

/** 홈 바로가기 메뉴 (아이콘 · 색). 하단 탭에 없는 화면을 모아 둔다. */
const quickMenu: {
  href: string;
  label: string;
  icon: ReactNode;
  tone: string;
}[] = [
  {
    href: "/prayer",
    label: "기도부탁",
    icon: <HandRaisedIcon />,
    tone: "bg-[#E8F1FF] text-[#2B6CD4] dark:bg-[#2B6CD4]/20 dark:text-[#7DB0FF]",
  },
  {
    href: "/bible/read",
    label: "성경 읽기",
    icon: <BookOpenIcon />,
    tone: "bg-[#FFF4DC] text-[#E8A317] dark:bg-[#E8A317]/20 dark:text-[#FFC94D]",
  },
  {
    href: "/notes",
    label: "필기 노트",
    icon: <PencilSquareIcon />,
    tone: "bg-[#F1ECFF] text-[#7C5CE0] dark:bg-[#7C5CE0]/25 dark:text-[#B9A5FF]",
  },
  {
    href: "/channel",
    label: "부서 채널",
    icon: <ChatBubbleLeftRightIcon />,
    tone: "bg-[#E5F8EE] text-[#1FA463] dark:bg-[#1FA463]/20 dark:text-[#5FD99A]",
  },
  {
    href: "/notice",
    label: "공지사항",
    icon: <BellIcon />,
    tone: "bg-[#FFECEC] text-[#F04452] dark:bg-[#F04452]/20 dark:text-[#FF8A93]",
  },
  {
    href: "/board",
    label: "사진첩",
    icon: <PhotoIcon />,
    tone: "bg-[#E6F7FB] text-[#1A9FC0] dark:bg-[#1A9FC0]/20 dark:text-[#5FD0EC]",
  },
  {
    href: "/carpool",
    label: "차량",
    icon: <TruckIcon />,
    tone: "bg-[#EEF1F5] text-[#4E5968] dark:bg-white/10 dark:text-[#C3CAD3]",
  },
  {
    href: "/suggestion",
    label: "건의사항",
    icon: <LightBulbIcon />,
    tone: "bg-[#FFF0E6] text-[#F27A1A] dark:bg-[#F27A1A]/20 dark:text-[#FFAA66]",
  },
];

/** 홈의 출석 카드 문구: 오늘 열린 모임 → 다음 일정 순으로 알려 준다. */
const loadAttendanceText = async () => {
  try {
    const attendance = await fetchMyAttendanceApi();

    if (attendance.todaySession) {
      return attendance.isTodayChecked
        ? `오늘 ${attendance.todaySession.title}\n출석 완료!`
        : `오늘 ${attendance.todaySession.title}\n출석을 받고 있어요.`;
    }
    const next = await fetchNextScheduleApi(getTodayKey());

    if (next) {
      const [, month, day] = next.date.split("-").map(Number);

      return `다음 모임은\n${month}/${day} ${next.title}`;
    }
  } catch {
    // 불러오지 못하면 기본 문구를 쓴다.
  }

  return "오늘 출석할\n모임을 확인해요.";
};

export default function MobileView() {
  const { channelList } = useChannelList();
  const [noticeList, setNoticeList] = useState<Notice[]>([]);
  const [mannaRanking, setMannaRanking] = useState<MannaRank[]>([]);
  const [greetingName, setGreetingName] = useState("");
  const [attendanceText, setAttendanceText] =
    useState("오늘 출석할\n모임을 확인해요.");
  const [albumCardList, setAlbumCardList] = useState<
    { title: string; img: string; createAt: string; href: string }[]
  >([]);

  useEffect(() => {
    fetchNoticeListApi()
      .then(setNoticeList)
      .catch(() => setNoticeList([]));
    setGreetingName(getSession()?.name ?? "");
    fetchMyProfileApi()
      .then((me) => me && setGreetingName(`${me.name} ${me.title}`.trim()))
      .catch(() => undefined);
    loadAttendanceText().then(setAttendanceText);
    fetchAlbumListApi()
      .then((albumList) =>
        setAlbumCardList(
          albumList
            .filter((album) => album.coverUrl)
            .slice(0, 6)
            .map((album) => ({
              title: album.title,
              img: album.coverUrl,
              createAt: album.createdAt ? getRelativeTime(album.createdAt) : "",
              href: `/board/albums/${album.id}`,
            })),
        ),
      )
      .catch(() => setAlbumCardList([]));
    fetchMannaRankingApi(10)
      .then(setMannaRanking)
      .catch(() => setMannaRanking([]));
  }, []);

  return (
    <div>
      {/* 맨 위: 로고 · 알림 (휴대폰 · 태블릿) */}
      <header className="flex items-center justify-between lg:hidden">
        <div className="flex items-center gap-2">
          <Logo height={26} width={26} />
          <span className="text-[17px] font-bold tracking-tight text-foreground">
            춘천교회 청년회
          </span>
        </div>
        <Link
          aria-label="공지사항"
          className="app-pressable -mr-1.5 flex size-10 items-center justify-center rounded-full text-[#8B95A1] dark:text-[#8E8E93]"
          href="/notice"
        >
          <BellIcon className="size-6" />
        </Link>
      </header>

      {/* 인사 */}
      <div className="pb-1 pt-5 lg:pt-0">
        <p className="text-[24px] font-bold leading-snug tracking-[-0.02em] text-foreground">
          {greetingName ? `${greetingName}님,` : "안녕하세요,"}
          <br />
          오늘도 반가워요
        </p>
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-8">
        <div>
          {/* 맨 위: 푯대 말씀 */}
          <Section>
            <VerseCard />
          </Section>

          {/* 출석 · 만나 바로가기 */}
          <Section>
            <div className="grid grid-cols-2 gap-3">
              <Link href="/attendance">
                <SubCard
                  contnet={attendanceText}
                  icon={<CheckBadgeIcon className="size-6" />}
                  title="출석 체크"
                />
              </Link>
              <Link href="/bible">
                <SubCard
                  contnet={`오늘 하루를\n만나로 시작해요.`}
                  icon={<SparklesIcon className="size-6" />}
                  title="오늘의 만나"
                  tone="amber"
                />
              </Link>
            </div>
          </Section>

          {/* 바로가기 메뉴 */}
          <Section>
            <nav className="app-card grid grid-cols-4 gap-y-4 px-2 py-5">
              {quickMenu.map((item) => (
                <Link
                  key={item.href}
                  className="app-pressable flex flex-col items-center gap-2"
                  href={item.href}
                >
                  <span
                    className={`flex size-12 items-center justify-center rounded-2xl [&>svg]:size-6 ${item.tone}`}
                  >
                    {item.icon}
                  </span>
                  <span className="text-[12px] font-medium text-foreground/80">
                    {item.label}
                  </span>
                </Link>
              ))}
            </nav>
          </Section>

          {/* 날씨 (작은 바) */}
          <Section>
            <WeatherCard />
          </Section>

          {/* 만나 랭킹 */}
          <Section>
            <div className="app-card p-5">
              <SectionHeader
                href="/bible"
                linkLabel="랭킹 보기"
                title="만나 랭킹"
              />
              {mannaRanking.length > 0 ? (
                <CustomSlider
                  autoplay={true}
                  customClass="h-11"
                  data={mannaRanking}
                  direction="vertical"
                  renderSlide={RankSlider}
                />
              ) : (
                <p className="flex h-11 items-center text-sm text-default-500">
                  오늘의 만나를 남기고 첫 번째 랭커가 되어 보세요.
                </p>
              )}
            </div>
          </Section>

          <Section>
            <SalvationBirthdayCard />
          </Section>
        </div>

        <div>
          {/* 부서 채널 */}
          <Section>
            <div className="app-card p-5">
              <SectionHeader href="/channel" title="부서 채널" />
              <div className="grid grid-cols-3 gap-2">
                {channelList.map((channel) => (
                  <Link
                    key={channel.id}
                    className={`app-pressable flex flex-col items-center gap-1.5 rounded-2xl py-3.5 text-[13px] font-semibold ${channel.colorClass}`}
                    href={`/channel/${channel.id}`}
                  >
                    <span className="text-[22px] leading-none">
                      {channel.emoji}
                    </span>
                    {channel.name}
                  </Link>
                ))}
              </div>
            </div>
          </Section>

          {/* 공지사항 */}
          <Section>
            <div className="app-card px-5 pb-2 pt-5">
              <SectionHeader
                className="!pb-1"
                href="/notice"
                title="공지사항"
              />
              {noticeList.length === 0 ? (
                <p className="py-6 text-center text-sm text-default-500">
                  새 공지가 없어요.
                </p>
              ) : (
                <ul className="flex flex-col divide-y divide-divider">
                  {noticeList.slice(0, 3).map((notice) => (
                    <li key={notice.id}>
                      <NoticeListItem compact notice={notice} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Section>

          {/* 부서 후기 (사진첩) */}
          <Section>
            <SectionHeader
              className="px-1"
              href="/board"
              linkLabel="사진첩"
              title="부서 후기"
            />
            {albumCardList.length === 0 ? (
              <p className="app-empty">
                아직 올라온 사진이 없어요.
                <br />첫 앨범을 만들어 보세요.
              </p>
            ) : (
              <CustomSlider
                autoplay={true}
                breakpoints={{
                  768: { slidesPerView: 3 },
                  1024: { slidesPerView: 2 },
                }}
                customClass="h-full !pb-1"
                data={albumCardList}
                renderSlide={ImageCard}
                slidesPerView={2}
                spaceBetween={12}
              />
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}

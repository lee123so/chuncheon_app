"use client";

import BottomNav from "@/components/common/NavBar";
import RankSlider from "@/components/RankingSlider";
import WeatherCard from "@/components/WeatherCard";
import {
  ArrowRightIcon,
  CheckSubIcon1,
  CheckSubIcon2,
  Logo,
  RightArrowIcon,
  SunIcon,
} from "@/config/icons";
import {
  Badge,
  Avatar,
  Image,
  Card,
  CardHeader,
  CardBody,
  Button,
} from "@heroui/react";
import SubCard from "@/components/SubCard";
import CustomSlider from "@/components/CustomSlider";
import { ReactNode } from "react";
import Link from "next/link";
import { imageList } from "@/data/test";
import { MannaRank, fetchMannaRankingApi } from "@/apis/mannaApi";
import ImageCard from "@/components/ImageCard";
import Section from "@/components/ui/Section";
import { channelList } from "@/data/channel";
import NoticeListItem from "@/components/notice/NoticeListItem";
import { Notice, fetchNoticeListApi } from "@/apis/noticeApi";
import { useEffect, useState } from "react";
import SalvationBirthdayCard from "@/components/SalvationBirthdayCard";
export default function MobileView() {
  const [noticeList, setNoticeList] = useState<Notice[]>([]);
  const [mannaRanking, setMannaRanking] = useState<MannaRank[]>([]);

  useEffect(() => {
    fetchNoticeListApi().then(setNoticeList);
    fetchMannaRankingApi(10)
      .then(setMannaRanking)
      .catch(() => setMannaRanking([]));
  }, []);

  return (
    <div className="">
      {/* Header */}
      <header className=" text-[#005197] justify-between items-center gap-1 font-light text-lg  flex lg:hidden">
        <div className="flex gap-1 items-end">
          <Logo width={28} height={28} />
          <h1 className="text-lg font-bold">춘천교회 청년회</h1>
        </div>
      </header>
      <div className="lg:grid lg:grid-cols-2 lg:gap-x-8">
        <div>
          {/* Search Section */}
          <Section>
            <WeatherCard />
          </Section>
          {/* Category Section */}
          <Section>
            <h3 className="pb-2">
              <span className="font-bold  text-lg">이희수 형제</span> 님
              안녕하세요.
            </h3>
            <div className="flex gap-3">
              <SubCard
                title="출석 체크"
                contnet={`오늘은 토요교제가\n있는 날이에요.`}
                icon={<CheckSubIcon1 />}
              />
              <Link className="w-full" href="/bible">
                <SubCard
                  title="오늘의 만나"
                  contnet={`오늘 하루를\n만나로 시작해요.`}
                  icon={<CheckSubIcon2 />}
                />
              </Link>
            </div>
          </Section>

          <Section>
            <SalvationBirthdayCard />
          </Section>

          <Section>
            <p className="text-sm font-semibold py-2 text-color_text_sub">
              만나 랭킹
            </p>
            <div className="flex gap-6 items-center">
              {mannaRanking.length > 0 ? (
                <CustomSlider
                  data={mannaRanking}
                  customClass="h-10"
                  autoplay={true}
                  direction="vertical"
                  renderSlide={RankSlider}
                />
              ) : (
                <p className="h-10 flex-1 flex items-center text-sm text-default-500">
                  오늘의 만나를 남기고 첫 번째 랭커가 되어 보세요.
                </p>
              )}
              <Button
                isIconOnly
                aria-label="만나 랭킹 보기"
                as={Link}
                href="/bible"
                radius="full"
                size="sm"
                color="primary"
              >
                <ArrowRightIcon width={15} strokeWidth={"2"} />
              </Button>
            </div>
          </Section>
          <Section>
            <Link
              className="flex items-center justify-between rounded-2xl bg-blue-50 px-4 py-3 dark:bg-slate-800"
              href="/prayer"
            >
              <div>
                <p className="text-sm font-semibold text-[#005197] dark:text-blue-300">
                  기도부탁
                </p>
                <p className="text-xs text-default-500">
                  서로의 기도제목을 나누고 함께 기도해요.
                </p>
              </div>
              <span className="text-gray-400">
                <RightArrowIcon />
              </span>
            </Link>
          </Section>
          <Section>
            <div className="flex items-center justify-between pb-2">
              <p className="text-sm font-semibold text-color_text_sub">
                부서 채널
              </p>
              <Link
                className="flex items-center gap-0.5 text-xs text-gray-400"
                href="/channel"
              >
                전체 보기 <RightArrowIcon />
              </Link>
            </div>
            <div className="flex gap-2">
              {channelList.map((channel) => (
                <Link
                  key={channel.id}
                  className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-3 text-sm font-semibold ${channel.colorClass}`}
                  href={`/channel/${channel.id}`}
                >
                  <span className="text-xl">{channel.emoji}</span>
                  {channel.name}
                </Link>
              ))}
            </div>
          </Section>
        </div>
        <div>
          <Section>
            <Card className="w-full px-2">
              <CardHeader className="pb-0">
                <Link
                  className="w-full flex justify-between items-center"
                  href="/notice"
                >
                  <p className="text-sm font-semibold pt-2 text-color_text_sub dark:text-color_light">
                    공지사항
                  </p>
                  <div className=" text-gray-300">
                    <RightArrowIcon />
                  </div>
                </Link>
              </CardHeader>
              <CardBody className="py-1">
                <ul className="flex flex-col divide-y divide-gray-100 dark:divide-slate-800">
                  {noticeList.slice(0, 3).map((notice) => (
                    <li key={notice.id}>
                      <NoticeListItem compact notice={notice} />
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          </Section>
          <Section>
            <div className="flex items-center justify-between py-4">
              <p className="text-sm font-semibold text-color_text_sub">
                부서 후기
              </p>
              <Link
                className="flex items-center gap-0.5 text-xs text-gray-400"
                href="/board"
              >
                사진첩 <RightArrowIcon />
              </Link>
            </div>
            <div>
              <CustomSlider
                spaceBetween={10}
                slidesPerView={2}
                breakpoints={{
                  768: { slidesPerView: 3 },
                  1024: { slidesPerView: 2 },
                }}
                customClass="h-full"
                data={imageList}
                autoplay={true}
                renderSlide={ImageCard}
              />
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

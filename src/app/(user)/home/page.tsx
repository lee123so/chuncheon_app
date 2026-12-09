"use client";

import BottomNav from "@/components/common/NavBar";
import RankSlider from "@/components/RankingSlider";
import WeatherCard from "@/components/WeatherCard";
import { InformationCircleIcon } from "@heroicons/react/24/outline";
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
import { imageList, rankData } from "@/data/test";
import ImageCard from "@/components/ImageCard";
import Section from "@/components/ui/Section";
import { channelList } from "@/data/channel";
export default function MobileView() {
  return (
    <div className="">
      {/* Header */}
      <header className=" text-[#005197] justify-between items-center gap-1 font-light text-lg  flex">
        <div className="flex gap-1 items-end">
          <Logo width={28} height={28} />
          <h1 className="text-lg font-bold">춘천교회 청년회</h1>
        </div>
      </header>
      {/* Search Section */}
      <Section>
        <WeatherCard />
      </Section>
      {/* Category Section */}
      <Section>
        <h3 className="pb-2">
          <span className="font-bold  text-lg">이희수 형제</span> 님 안녕하세요.
        </h3>
        <div className="flex gap-3">
          <SubCard
            title="출석 체크"
            contnet={`오늘은 토요교제가\n있는 날이에요.`}
            icon={<CheckSubIcon1 />}
          />
          <SubCard
            title="만나 묵상"
            contnet={`오늘 하루를\n만나로 시작해요.`}
            icon={<CheckSubIcon2 />}
          />
        </div>
      </Section>

      <Section>
        <p className="text-sm font-semibold py-2 text-color_text_sub">
          만나 랭킹
        </p>
        <div className="flex gap-6 items-center">
          <CustomSlider
            data={rankData}
            customClass="h-10"
            autoplay={true}
            direction="vertical"
            renderSlide={RankSlider}
          />
          <Button
            isIconOnly
            aria-label="Like"
            radius="full"
            size="sm"
            color="primary"
          >
            <ArrowRightIcon width={15} strokeWidth={"2"} />
          </Button>
        </div>
      </Section>
      <Section>
        <div className="flex items-center justify-between pb-2">
          <p className="text-sm font-semibold text-color_text_sub">부서 채널</p>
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
      <Section>
        <Card className="w-full px-2">
          <CardHeader className="pb-0">
            <div className="w-full flex justify-between items-center">
              <p className="text-sm font-semibold pt-2 text-color_text_sub">
                공지사항
              </p>
              <div className=" text-gray-300">
                {" "}
                <RightArrowIcon />
              </div>
            </div>
          </CardHeader>
          <CardBody>
            <div className="flex flex-col ">
              <ul>
                <li className=" py-2 flex items-center justify-start gap-2">
                  <div>
                    <div className="w-10 h-10 bg-gray-100 dark:bg-slate-800 flex  items-center justify-center rounded-2xl">
                      <InformationCircleIcon className="size-8 dark:text-gray-400 text-color_warning" />
                    </div>
                  </div>
                  <div>
                    <strong className="text-gray-400 font-light text-sm">
                      공지
                    </strong>
                    <p className="tracking-wide line-clamp-1 text-gray-800 dark:text-gray-50  text-sm antialiased">
                      청년회 회비 관련해서 공지 드립니다. 청년회 회비는 직장인
                      15000원 비 직장인 10000원 입니다.
                    </p>
                  </div>
                </li>
                <li className=" py-2 flex items-center justify-start gap-2">
                  <div>
                    <div className="w-10 h-10 bg-gray-100 flex dark:bg-slate-800  items-center justify-center rounded-2xl">
                      <InformationCircleIcon className="size-8 dark:text-gray-400 text-color_warning" />
                    </div>
                  </div>
                  <div>
                    <strong className="text-gray-400  font-light text-sm">
                      공지
                    </strong>
                    <p className="tracking-wide line-clamp-1 text-gray-800  text-sm dark:text-gray-50 antialiased">
                      청년회 회비 관련해서 공지 드립니다. 청년회 회비는 직장인
                      15000원 비 직장인 10000원 입니다.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </CardBody>
        </Card>
      </Section>
      <Section>
        <div className="flex items-center justify-between py-4">
          <p className="text-sm font-semibold text-color_text_sub">부서 후기</p>
          <Link
            className="flex items-center gap-0.5 text-xs text-gray-400"
            href="/board"
          >
            사진 게시판 <RightArrowIcon />
          </Link>
        </div>
        <div>
          <CustomSlider
            spaceBetween={10}
            slidesPerView={2}
            customClass="h-full"
            data={imageList}
            autoplay={true}
            renderSlide={ImageCard}
          />
        </div>
      </Section>
    </div>
  );
}

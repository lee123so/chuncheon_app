"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardBody, Chip } from "@heroui/react";
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

import { fetchChannelPostListApi, isChannelConnected } from "@/apis/channelApi";
import { getRelativeTime } from "@/apis/boardApi";
import { ChannelPost, channelList } from "@/data/channel";
import { fetchMyProfileApi } from "@/apis/memberApi";

export default function ChannelListPage() {
  const [postList, setPostList] = useState<ChannelPost[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [myDepartmentId, setMyDepartmentId] = useState("");

  useEffect(() => {
    const handleLoad = async () => {
      try {
        setPostList(await fetchChannelPostListApi());
      } catch (error) {
        setErrorMessage((error as Error).message);
      }
    };

    handleLoad();
    fetchMyProfileApi()
      .then((me) => setMyDepartmentId(me?.departmentId ?? ""))
      .catch(() => setMyDepartmentId(""));
  }, []);

  // 내 부서 채널을 맨 위로
  const sortedChannelList = [...channelList].sort(
    (a, b) =>
      Number(b.id === myDepartmentId) - Number(a.id === myDepartmentId)
  );

  return (
    <div className="pb-4">
      <header className="flex items-center gap-1 py-2">
        <Link aria-label="홈으로" className="p-1 -ml-1" href="/home">
          <ChevronLeftIcon className="size-5" />
        </Link>
        <h1 className="text-lg font-bold text-[#005197] dark:text-blue-300">
          부서 채널
        </h1>
      </header>

      {!isChannelConnected && (
        <p className="mt-2 rounded-xl bg-amber-50 dark:bg-amber-900/30 px-3 py-2 text-xs text-amber-700 dark:text-amber-200">
          체험 모드예요. 샘플 글이 보이고, 새로 쓴 글은 이 기기에만 저장돼요.
        </p>
      )}

      {errorMessage && (
        <p className="py-4 text-center text-sm text-color_error">{errorMessage}</p>
      )}

      <ul className="mt-4 flex flex-col gap-3">
        {sortedChannelList.map((channel) => {
          const channelPostList = postList.filter(
            (post) => post.channelId === channel.id
          );
          const latestNotice = channelPostList.find((post) => post.type === "notice");
          const isMyChannel = channel.id === myDepartmentId;

          return (
            <li key={channel.id}>
              <Card
                isPressable
                as={Link}
                className="w-full"
                href={`/channel/${channel.id}`}
                shadow="sm"
              >
                <CardBody className="flex flex-row items-center gap-3 p-4">
                  <div
                    className={`flex size-12 shrink-0 items-center justify-center rounded-2xl text-2xl ${channel.colorClass}`}
                  >
                    {channel.emoji}
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-1.5">
                      <b>{channel.name}</b>
                      {isMyChannel && (
                        <Chip color="primary" size="sm" variant="flat">
                          내 부서
                        </Chip>
                      )}
                      <span className="text-xs text-default-400">
                        글 {channelPostList.length}
                      </span>
                    </div>
                    <p className="line-clamp-1 text-xs text-default-500">
                      {latestNotice
                        ? `📢 ${latestNotice.title} · ${getRelativeTime(latestNotice.createdAt)}`
                        : channel.description}
                    </p>
                  </div>
                  <ChevronRightIcon className="size-4 shrink-0 text-default-300" />
                </CardBody>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

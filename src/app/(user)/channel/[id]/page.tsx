"use client";

import { Key, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Button,
  Card,
  CardBody,
  Chip,
  Spinner,
  Tab,
  Tabs,
} from "@heroui/react";
import {
  ChatBubbleLeftRightIcon,
  ChevronLeftIcon,
  MegaphoneIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";

import { fetchChannelPostListApi, isChannelConnected } from "@/apis/channelApi";
import { getRelativeTime } from "@/apis/boardApi";
import { useChannelList } from "@/apis/departmentApi";
import { ChannelPost } from "@/data/channel";

type FilterKey = "all" | "notice" | "post";

const PostItem = ({ post }: { post: ChannelPost }) => {
  const isNotice = post.type === "notice";

  return (
    <li>
      <Card
        isPressable
        as={Link}
        className={`w-full ${isNotice ? "border border-primary-200 dark:border-primary-800" : ""}`}
        href={`/channel/${post.channelId}/${post.id}`}
        shadow="sm"
      >
        <CardBody className="flex flex-col gap-1 p-4 text-left">
          <div className="flex items-center gap-1.5">
            {isNotice && (
              <Chip
                color="primary"
                size="sm"
                startContent={<MegaphoneIcon className="size-3" />}
                variant="flat"
              >
                공지
              </Chip>
            )}
            <b className="line-clamp-1">{post.title}</b>
          </div>
          {post.content && (
            <p className="line-clamp-2 whitespace-pre-line text-sm text-default-600">
              {post.content}
            </p>
          )}
          <p className="text-xs text-default-400">
            {post.author} · {getRelativeTime(post.createdAt)}
          </p>
        </CardBody>
      </Card>
    </li>
  );
};

export default function ChannelPage() {
  const { id } = useParams<{ id: string }>();
  const { channelList, isLoading: isChannelLoading } = useChannelList();
  const channel = channelList.find((item) => item.id === id);
  const [postList, setPostList] = useState<ChannelPost[]>([]);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const handleLoad = async () => {
      try {
        setPostList(await fetchChannelPostListApi(id));
      } catch (error) {
        setErrorMessage((error as Error).message);
      } finally {
        setIsLoading(false);
      }
    };

    handleLoad();
  }, [id]);

  if (!channel && isChannelLoading) return null;

  if (!channel) {
    return (
      <div className="py-20 text-center text-sm text-gray-400">
        <p>채널을 찾을 수 없어요.</p>
        <Link className="mt-2 inline-block text-primary" href="/channel">
          채널 목록으로
        </Link>
      </div>
    );
  }

  const noticeList = postList.filter((post) => post.type === "notice");
  const generalPostList = postList.filter((post) => post.type === "post");
  // 전체 탭: 공지를 위에 고정하고 그 아래 게시물
  const visiblePostList =
    filter === "notice"
      ? noticeList
      : filter === "post"
        ? generalPostList
        : [...noticeList, ...generalPostList];
  const writeType = filter === "notice" ? "notice" : "post";

  return (
    <div className="pb-4">
      <header className="flex items-center justify-between py-2">
        <div className="flex items-center gap-1">
          <Link
            aria-label="채널 목록으로"
            className="p-1 -ml-1"
            href="/channel"
          >
            <ChevronLeftIcon className="size-5" />
          </Link>
          <h1 className="text-lg font-bold text-[#005197] dark:text-blue-300">
            {channel.emoji} {channel.name}
          </h1>
        </div>
        <Button
          as={Link}
          color="primary"
          href={`/channel/${channel.id}/write?type=${writeType}`}
          radius="full"
          size="sm"
          startContent={<PencilSquareIcon className="size-4" />}
        >
          글쓰기
        </Button>
      </header>
      <p className="text-xs text-default-500">{channel.description}</p>

      {!isChannelConnected && (
        <p className="mt-2 rounded-xl bg-amber-50 dark:bg-amber-900/30 px-3 py-2 text-xs text-amber-700 dark:text-amber-200">
          체험 모드예요. 새로 쓴 글은 이 기기에만 저장돼요.
        </p>
      )}

      <Tabs
        fullWidth
        aria-label="글 종류"
        className="mt-4"
        selectedKey={filter}
        onSelectionChange={(key: Key) => setFilter(key as FilterKey)}
      >
        <Tab key="all" title={`전체 ${postList.length}`} />
        <Tab key="notice" title={`공지 ${noticeList.length}`} />
        <Tab key="post" title={`게시물 ${generalPostList.length}`} />
      </Tabs>

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      )}

      {errorMessage && (
        <p className="py-20 text-center text-sm text-color_error">
          {errorMessage}
        </p>
      )}

      {!isLoading && !errorMessage && visiblePostList.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-gray-400">
          <ChatBubbleLeftRightIcon className="size-12" />
          <p className="text-sm">아직 글이 없어요.</p>
          <Button
            as={Link}
            color="primary"
            href={`/channel/${channel.id}/write?type=${writeType}`}
            variant="flat"
          >
            첫 글 쓰기
          </Button>
        </div>
      )}

      <ul className="mt-3 flex flex-col gap-3">
        {visiblePostList.map((post) => (
          <PostItem key={post.id} post={post} />
        ))}
      </ul>
    </div>
  );
}

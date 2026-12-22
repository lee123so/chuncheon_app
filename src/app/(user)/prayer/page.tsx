"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card, CardBody, Spinner } from "@heroui/react";
import {
  ChatBubbleOvalLeftIcon,
  ChevronLeftIcon,
  HeartIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolidIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";

import { getRelativeTime } from "@/apis/boardApi";
import { canDeletePost } from "@/apis/postEditApi";
import {
  PrayerRequest,
  deletePrayerApi,
  fetchPrayerListApi,
  getDisplayAuthor,
  getPrayedIdList,
  isPrayerConnected,
  togglePrayApi,
} from "@/apis/prayerApi";
import { fetchCommentCountMapApi } from "@/apis/commentApi";
import PostOwnerActions from "@/components/common/PostOwnerActions";
import { CommentSection } from "@/components/common/PostReactions";

export default function PrayerPage() {
  const [prayerList, setPrayerList] = useState<PrayerRequest[]>([]);
  const [prayedIdList, setPrayedIdList] = useState<string[]>([]);
  const [pendingId, setPendingId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [commentCountMap, setCommentCountMap] = useState<Record<string, number>>({});
  const [openCommentId, setOpenCommentId] = useState("");

  useEffect(() => {
    const handleLoad = async () => {
      try {
        setPrayedIdList(getPrayedIdList());
        setPrayerList(await fetchPrayerListApi());
        fetchCommentCountMapApi("prayer").then(setCommentCountMap).catch(() => {});
      } catch (error) {
        setErrorMessage((error as Error).message);
      } finally {
        setIsLoading(false);
      }
    };

    handleLoad();
  }, []);

  const handlePray = async (prayer: PrayerRequest) => {
    if (pendingId) return;
    setPendingId(prayer.id);
    try {
      const { prayCount, hasPrayed } = await togglePrayApi(prayer);

      setPrayerList((list) =>
        list.map((item) => (item.id === prayer.id ? { ...item, prayCount } : item))
      );
      setPrayedIdList((idList) =>
        hasPrayed ? [...idList, prayer.id] : idList.filter((id) => id !== prayer.id)
      );
    } catch (error) {
      alert((error as Error).message);
    } finally {
      setPendingId("");
    }
  };

  const handleDelete = async (prayer: PrayerRequest) => {
    await deletePrayerApi(prayer.id);
    setPrayerList((list) => list.filter((item) => item.id !== prayer.id));
  };

  return (
    <div className="pb-4">
      <header className="flex items-center justify-between py-2">
        <div className="flex items-center gap-1">
          <Link aria-label="홈으로" className="app-back-btn" href="/home">
            <ChevronLeftIcon className="size-5" />
          </Link>
          <h1 className="app-nav-title">
            기도부탁
          </h1>
        </div>
        <Button
          as={Link}
          color="primary"
          href="/prayer/write"
          radius="full"
          size="sm"
          startContent={<PlusIcon className="size-4" />}
        >
          부탁하기
        </Button>
      </header>

      <p className="mt-1 text-sm text-default-500">
        서로의 짐을 지라 그리하여 그리스도의 법을 성취하라 (갈 6:2)
      </p>

      {!isPrayerConnected && (
        <p className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-900/30 px-3 py-2 text-xs text-amber-700 dark:text-amber-200">
          체험 모드예요. 지금 올린 기도부탁은 이 기기에만 저장되고 다른 사람에게는
          보이지 않아요.
        </p>
      )}

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      )}

      {errorMessage && (
        <p className="py-20 text-center text-sm text-color_error">{errorMessage}</p>
      )}

      {!isLoading && !errorMessage && prayerList.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-20 text-gray-400">
          <HeartIcon className="size-12" />
          <p className="text-sm">아직 올라온 기도부탁이 없어요.</p>
          <Button as={Link} color="primary" href="/prayer/write" variant="flat">
            첫 기도부탁 올리기
          </Button>
        </div>
      )}

      <ul className="mt-4 flex flex-col gap-3">
        {prayerList.map((prayer) => {
          const hasPrayed = prayedIdList.includes(prayer.id);
          const commentCount = commentCountMap[prayer.id] ?? 0;
          const isCommentOpen = openCommentId === prayer.id;

          return (
            <li key={prayer.id}>
              <Card className="w-full" shadow="sm">
                <CardBody className="gap-3 p-4">
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-800 dark:text-gray-100">
                    {prayer.content}
                  </p>
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-default-500">
                      {getDisplayAuthor(prayer)} · {getRelativeTime(prayer.createdAt)}
                    </p>
                    <div className="flex items-center gap-1">
                      <Button
                        aria-expanded={isCommentOpen}
                        radius="full"
                        size="sm"
                        startContent={<ChatBubbleOvalLeftIcon className="size-4" />}
                        variant="light"
                        onPress={() => setOpenCommentId(isCommentOpen ? "" : prayer.id)}
                      >
                        댓글 {commentCount > 0 && commentCount}
                      </Button>
                      <Button
                        aria-pressed={hasPrayed}
                        className={clsx(
                          "font-semibold",
                          hasPrayed ? "text-white" : "text-[#005197] dark:text-blue-300"
                        )}
                        color="primary"
                        isLoading={pendingId === prayer.id}
                        radius="full"
                        size="sm"
                        startContent={
                          pendingId === prayer.id ? null : hasPrayed ? (
                            <HeartSolidIcon className="size-4" />
                          ) : (
                            <HeartIcon className="size-4" />
                          )
                        }
                        variant={hasPrayed ? "solid" : "flat"}
                        onPress={() => handlePray(prayer)}
                      >
                        함께 기도해요 {prayer.prayCount > 0 && prayer.prayCount}
                      </Button>
                    </div>
                  </div>
                  {canDeletePost(prayer.isMine) && (
                    <div className="-my-1 flex items-center justify-between">
                      <p className="text-xs text-default-500">
                        {prayer.isMine && "내가 올린 글"}
                      </p>
                      <PostOwnerActions
                        canDelete
                        canEdit={prayer.isMine}
                        editHref={`/prayer/write?edit=${prayer.id}`}
                        label="글"
                        onDelete={() => handleDelete(prayer)}
                      />
                    </div>
                  )}
                  {isCommentOpen && (
                    <div className="border-t border-default-200 pt-3">
                      {prayer.isMine && prayer.isAnonymous && (
                        <p className="mb-3 text-xs text-default-500">
                          댓글에는 내 이름이 보여요. 익명으로 두려면 댓글을 남기지
                          마세요.
                        </p>
                      )}
                      <CommentSection
                        targetId={prayer.id}
                        targetType="prayer"
                        onCountChange={(count) =>
                          setCommentCountMap((countMap) => ({ ...countMap, [prayer.id]: count }))
                        }
                      />
                    </div>
                  )}
                </CardBody>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

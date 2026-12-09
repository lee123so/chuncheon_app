"use client";

import { useMemo, useState } from "react";
import { Button, Card, CardBody, Chip, Input } from "@heroui/react";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";

import { adminDelete, adminSelect, eq, formatDateTime } from "@/apis/adminApi";
import {
  AdminListState,
  AdminTitle,
  Notice,
  confirmAction,
  useAdminData,
} from "@/components/admin/AdminUi";

type PrayerRow = {
  id: string;
  content: string;
  author: string;
  is_anonymous: boolean;
  pray_count: number;
  created_at: string;
};

const loadPrayerList = () =>
  adminSelect<PrayerRow>(
    "prayer_requests",
    "select=id,content,author,is_anonymous,pray_count,created_at&order=created_at.desc&limit=300",
  );

export default function AdminPrayerPage() {
  const { data, setData, isLoading, errorMessage } = useAdminData<PrayerRow[]>(
    loadPrayerList,
    [],
  );
  const [keyword, setKeyword] = useState("");
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const visibleList = useMemo(() => {
    const word = keyword.trim();

    return word
      ? data.filter(
          (prayer) =>
            prayer.content.includes(word) ||
            (!prayer.is_anonymous && prayer.author.includes(word)),
        )
      : data;
  }, [data, keyword]);

  const handleDelete = async (prayer: PrayerRow) => {
    if (!confirmAction("이 기도부탁 글을 지울까요? 되돌릴 수 없어요.")) return;
    setActionError("");
    try {
      await adminDelete("prayer_requests", eq("id", prayer.id));
      setData((list) => list.filter((item) => item.id !== prayer.id));
      setMessage("글을 지웠어요.");
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  return (
    <div className="pb-8">
      <AdminTitle
        description="부적절한 글이나 오래된 글을 정리해요. 익명 글은 관리자에게도 이름을 보여 주지 않아요."
        title={`기도부탁 ${data.length ? `${data.length}개` : ""}`}
      />
      <div className="flex flex-col gap-3 pb-3">
        <Input
          aria-label="기도부탁 검색"
          placeholder="내용이나 이름으로 찾기"
          startContent={
            <MagnifyingGlassIcon className="size-4 text-gray-400" />
          }
          value={keyword}
          onValueChange={setKeyword}
        />
        <Notice>{message}</Notice>
        <Notice tone="error">{actionError}</Notice>
      </div>
      <AdminListState
        emptyText="기도부탁 글이 없어요."
        errorMessage={errorMessage}
        isEmpty={visibleList.length === 0}
        isLoading={isLoading}
      />
      <div className="grid gap-2 md:grid-cols-2">
        {visibleList.map((prayer) => (
          <Card key={prayer.id} className="w-full">
            <CardBody className="gap-2">
              <p className="whitespace-pre-line text-sm text-gray-800 dark:text-gray-100">
                {prayer.content}
              </p>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <span>{prayer.is_anonymous ? "익명" : prayer.author}</span>
                  <span>{formatDateTime(prayer.created_at)}</span>
                  <Chip size="sm" variant="flat">
                    🙏 {prayer.pray_count}
                  </Chip>
                </div>
                <Button
                  color="danger"
                  size="sm"
                  variant="light"
                  onPress={() => handleDelete(prayer)}
                >
                  삭제
                </Button>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  );
}

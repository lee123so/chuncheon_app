"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button, Card, CardBody, Chip, Input, Textarea } from "@heroui/react";
import clsx from "clsx";

import {
  adminDelete,
  adminInsert,
  adminSelect,
  eq,
  formatDateTime,
} from "@/apis/adminApi";
import { AdminTitle, Notice, confirmAction } from "@/components/admin/AdminUi";
import { AdminListState } from "@/components/admin/AdminUi";
import { useChannelList } from "@/apis/departmentApi";

type ChannelPostRow = {
  id: string;
  channel_id: string;
  type: "notice" | "post";
  title: string;
  content: string | null;
  author: string;
  created_at: string;
};

const getEmptyForm = (channelName: string) => ({
  title: "",
  content: "",
  author: `${channelName}장`,
});

export default function AdminChannelsPage() {
  const { channelList } = useChannelList();
  const [channelId, setChannelId] = useState("");
  const channel = channelList.find((item) => item.id === channelId) ?? {
    id: "",
    name: "",
    emoji: "",
    description: "",
    colorClass: "",
  };
  const [postList, setPostList] = useState<ChannelPostRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(() => getEmptyForm(""));
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const load = async (id: string) => {
    setIsLoading(true);
    setLoadError("");
    try {
      setPostList(
        await adminSelect<ChannelPostRow>(
          "channel_posts",
          `select=*&${eq("channel_id", id)}&order=created_at.desc&limit=200`,
        ),
      );
    } catch (error) {
      setLoadError((error as Error).message);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (!channelId && channelList.length) setChannelId(channelList[0].id);
  }, [channelId, channelList]);

  useEffect(() => {
    if (!channelId) return;
    load(channelId);
    setForm(getEmptyForm(channel.name));
    setMessage("");
    // 채널을 바꿀 때만 다시 불러온다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setActionError("");
    try {
      await adminInsert("channel_posts", {
        channel_id: channelId,
        type: "notice",
        title: form.title.trim(),
        content: form.content.trim(),
        author: form.author.trim() || `${channel.name}장`,
      });
      setMessage(`${channel.name} 채널에 공지를 올렸어요.`);
      setForm(getEmptyForm(channel.name));
      load(channelId);
    } catch (error) {
      setActionError((error as Error).message);
    }
    setIsSaving(false);
  };

  const handleDelete = async (post: ChannelPostRow) => {
    if (!confirmAction(`'${post.title}' 글을 지울까요? 되돌릴 수 없어요.`))
      return;
    setActionError("");
    try {
      await adminDelete("channel_posts", eq("id", post.id));
      setPostList((list) => list.filter((item) => item.id !== post.id));
      setMessage("글을 지웠어요.");
    } catch (error) {
      setActionError((error as Error).message);
    }
  };

  return (
    <div className="pb-8">
      <AdminTitle
        description="부서별 채널에 공지를 올리고, 부적절한 글을 정리해요."
        title="부서 채널"
      />
      <div className="flex flex-wrap gap-2 pb-4">
        {channelList.map((item) => (
          <button
            key={item.id}
            className={clsx(
              "rounded-full px-4 py-1.5 text-sm",
              item.id === channelId
                ? item.colorClass + " font-semibold"
                : "bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-gray-400",
            )}
            type="button"
            onClick={() => setChannelId(item.id)}
          >
            {item.emoji} {item.name}
          </button>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
        <div>
          <Card className="w-full">
            <CardBody>
              <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                  {channel.name} 공지 올리기
                </p>
                <Input
                  isRequired
                  label="제목"
                  maxLength={50}
                  value={form.title}
                  onValueChange={(title) => setForm({ ...form, title })}
                />
                <Textarea
                  label="내용"
                  maxLength={2000}
                  minRows={4}
                  value={form.content}
                  onValueChange={(content) => setForm({ ...form, content })}
                />
                <Input
                  label="작성자"
                  maxLength={20}
                  value={form.author}
                  onValueChange={(author) => setForm({ ...form, author })}
                />
                <Button
                  color="primary"
                  isDisabled={!form.title.trim()}
                  isLoading={isSaving}
                  type="submit"
                >
                  공지 올리기
                </Button>
              </form>
            </CardBody>
          </Card>
          <div className="flex flex-col gap-2 pt-3">
            <Notice>{message}</Notice>
            <Notice tone="error">{actionError}</Notice>
          </div>
        </div>

        <div className="pt-6 lg:pt-0">
          <p className="pb-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
            {channel.name} 글 {postList.length ? `${postList.length}개` : ""}
          </p>
          <AdminListState
            emptyText="아직 글이 없어요."
            errorMessage={loadError}
            isEmpty={postList.length === 0}
            isLoading={isLoading}
          />
          <div className="flex flex-col gap-2">
            {postList.map((post) => (
              <Card key={post.id} className="w-full">
                <CardBody className="gap-1.5">
                  <div className="flex items-center gap-2">
                    {post.type === "notice" && (
                      <Chip color="primary" size="sm" variant="flat">
                        공지
                      </Chip>
                    )}
                    <p className="min-w-0 flex-1 truncate font-semibold text-gray-800 dark:text-gray-50">
                      {post.title}
                    </p>
                  </div>
                  {post.content && (
                    <p className="line-clamp-2 whitespace-pre-line text-sm text-gray-500">
                      {post.content}
                    </p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-400">
                      {post.author} · {formatDateTime(post.created_at)}
                    </span>
                    <Button
                      color="danger"
                      size="sm"
                      variant="light"
                      onPress={() => handleDelete(post)}
                    >
                      삭제
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

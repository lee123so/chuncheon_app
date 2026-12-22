"use client";

import { FormEvent, Key, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Button, Input, Tab, Tabs, Textarea } from "@heroui/react";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

import { getSession } from "@/apis/supabaseAuth";
import {
  createChannelPostApi,
  fetchChannelPostApi,
  updateChannelPostApi,
} from "@/apis/channelApi";
import { useChannelList } from "@/apis/departmentApi";
import { ChannelPostType } from "@/data/channel";

// 사진 게시판과 같은 키를 써서, 한 번 적은 이름을 다시 채워 준다.
const AUTHOR_STORAGE_KEY = "chuncheon-board-author";
const TITLE_MAX_LENGTH = 50;
const CONTENT_MAX_LENGTH = 2000;

const ChannelWriteForm = () => {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { channelList, isLoading: isChannelLoading } = useChannelList();
  const channel = channelList.find((item) => item.id === id);
  const [type, setType] = useState<ChannelPostType>(
    searchParams.get("type") === "notice" ? "notice" : "post",
  );
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");

  // 로그인했으면 이름을 미리 채워 둔다.
  useEffect(() => {
    const name = getSession()?.name;

    if (name) setAuthor((prev) => prev || name);
  }, []);
  const [content, setContent] = useState("");
  const [isEditReady, setIsEditReady] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    // 처음 쓰면 로그인한 회원 이름을 작성자로 채워 둔다.
    setAuthor(
      localStorage.getItem(AUTHOR_STORAGE_KEY) ?? getSession()?.name ?? "",
    );
  }, []);

  // 고치기로 들어왔으면 원래 글을 채운다.
  useEffect(() => {
    if (!editId) return;
    fetchChannelPostApi(editId)
      .then((post) => {
        if (!post?.isMine) {
          setErrorMessage("내가 쓴 글만 고칠 수 있어요.");

          return;
        }
        setType(post.type);
        setTitle(post.title);
        setAuthor(post.author);
        setContent(post.content);
        setIsEditReady(true);
      })
      .catch((error: Error) => setErrorMessage(error.message));
  }, [editId]);

  const hasRequiredFields = Boolean(
    title.trim() && author.trim() && (!editId || isEditReady),
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!channel || !hasRequiredFields) return;

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      localStorage.setItem(AUTHOR_STORAGE_KEY, author.trim());
      if (editId) {
        await updateChannelPostApi(editId, {
          title: title.trim(),
          author: author.trim(),
          content: content.trim(),
        });
        router.replace(`/channel/${channel.id}/${editId}`);

        return;
      }
      const post = await createChannelPostApi({
        channelId: channel.id,
        type,
        title: title.trim(),
        author: author.trim(),
        content: content.trim(),
      });

      router.replace(`/channel/${channel.id}/${post.id}`);
    } catch (error) {
      setErrorMessage((error as Error).message);
      setIsSubmitting(false);
    }
  };

  if (!channel && isChannelLoading) return null;

  if (!channel) {
    return (
      <p className="py-20 text-center text-sm text-gray-400">
        채널을 찾을 수 없어요.
      </p>
    );
  }

  return (
    <form className="flex flex-col gap-4 pb-4" onSubmit={handleSubmit}>
      <header className="flex items-center gap-1 py-2">
        <Link
          aria-label={editId ? "글로" : "채널로"}
          className="app-back-btn"
          href={`/channel/${channel.id}${editId ? `/${editId}` : ""}`}
        >
          <ChevronLeftIcon className="size-5" />
        </Link>
        <h1 className="app-nav-title">
          {channel.name} {editId ? "글 고치기" : "글쓰기"}
        </h1>
      </header>

      {!editId && (
        <Tabs
          fullWidth
          aria-label="글 종류"
          selectedKey={type}
          onSelectionChange={(key: Key) => setType(key as ChannelPostType)}
        >
          <Tab key="post" title="게시물" />
          <Tab key="notice" title="공지" />
        </Tabs>
      )}
      {!editId && type === "notice" && (
        <p className="-mt-2 text-xs text-default-500">
          공지는 채널 맨 위에 고정돼요. 이 공지는 {channel.name} 채널에만
          보여요.
        </p>
      )}

      <Input
        isRequired
        label="제목"
        maxLength={TITLE_MAX_LENGTH}
        value={title}
        onValueChange={setTitle}
      />
      <Input
        isRequired
        label="이름"
        placeholder="예: 이희수"
        value={author}
        onValueChange={setAuthor}
      />
      <Textarea
        label="내용"
        maxLength={CONTENT_MAX_LENGTH}
        minRows={6}
        placeholder="내용을 적어 주세요."
        value={content}
        onValueChange={setContent}
      />

      {errorMessage && (
        <p className="text-sm text-color_error">{errorMessage}</p>
      )}

      <Button
        color="primary"
        isDisabled={!hasRequiredFields}
        isLoading={isSubmitting}
        size="lg"
        type="submit"
      >
        {editId ? "저장하기" : type === "notice" ? "공지 올리기" : "올리기"}
      </Button>
    </form>
  );
};

export default function ChannelWritePage() {
  return (
    <Suspense>
      <ChannelWriteForm />
    </Suspense>
  );
}

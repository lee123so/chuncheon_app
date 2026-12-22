"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Chip, Spinner } from "@heroui/react";
import { ChevronLeftIcon, MegaphoneIcon } from "@heroicons/react/24/outline";

import { deleteChannelPostApi, fetchChannelPostApi } from "@/apis/channelApi";
import { canDeletePost } from "@/apis/postEditApi";
import { getRelativeTime } from "@/apis/boardApi";
import { useChannelList } from "@/apis/departmentApi";
import { ChannelPost } from "@/data/channel";
import PostOwnerActions from "@/components/common/PostOwnerActions";
import { CommentSection, LikeButton } from "@/components/common/PostReactions";

export default function ChannelPostPage() {
  const { id, postId } = useParams<{ id: string; postId: string }>();
  const router = useRouter();
  const { channelList } = useChannelList();
  const channel = channelList.find((item) => item.id === id);
  const [post, setPost] = useState<ChannelPost | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const handleLoad = async () => {
      try {
        setPost(await fetchChannelPostApi(postId));
      } finally {
        setIsLoading(false);
      }
    };

    handleLoad();
  }, [postId]);

  const handleDelete = async () => {
    await deleteChannelPostApi(postId);
    router.replace(`/channel/${id}`);
  };

  return (
    <div className="pb-4">
      <header className="flex items-center gap-1 py-2">
        <Link aria-label="채널로" className="app-back-btn" href={`/channel/${id}`}>
          <ChevronLeftIcon className="size-5" />
        </Link>
        <h1 className="app-nav-title">
          {channel ? `${channel.emoji} ${channel.name}` : "부서 채널"}
        </h1>
      </header>

      {isLoading && (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      )}

      {!isLoading && !post && (
        <p className="py-20 text-center text-sm text-gray-400">
          글을 찾을 수 없어요.
        </p>
      )}

      {post && (
        <article className="mt-2 flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            {post.type === "notice" && (
              <Chip
                color="primary"
                size="sm"
                startContent={<MegaphoneIcon className="size-3" />}
                variant="flat"
              >
                공지
              </Chip>
            )}
            <h2 className="text-xl font-bold">{post.title}</h2>
            <p className="text-xs text-default-500">
              {post.author} · {getRelativeTime(post.createdAt)}
            </p>
          </div>
          <hr className="border-default-200" />
          <p className="whitespace-pre-line text-sm leading-relaxed">
            {post.content}
          </p>
          <div className="flex items-center justify-between">
            <LikeButton targetId={post.id} targetType="channel" />
            <PostOwnerActions
              canDelete={canDeletePost(Boolean(post.isMine))}
              canEdit={Boolean(post.isMine)}
              editHref={`/channel/${id}/write?edit=${post.id}`}
              label="글"
              onDelete={handleDelete}
            />
          </div>
          <hr className="border-default-200" />
          <CommentSection targetId={post.id} targetType="channel" />
        </article>
      )}
    </div>
  );
}

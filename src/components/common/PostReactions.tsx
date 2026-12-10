"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button, Spinner, Textarea } from "@heroui/react";
import {
  ChatBubbleOvalLeftIcon,
  HandThumbUpIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { HandThumbUpIcon as HandThumbUpSolidIcon } from "@heroicons/react/24/solid";

import { getRelativeTime } from "@/apis/boardApi";
import {
  COMMENT_MAX_LENGTH,
  CommentTargetType,
  LikeState,
  PostComment,
  createCommentApi,
  deleteCommentApi,
  fetchCommentListApi,
  fetchLikeStateApi,
  getMyUserId,
  toggleLikeApi,
} from "@/apis/commentApi";
import { isAdminSession } from "@/apis/supabaseAuth";

type TargetProps = { targetType: CommentTargetType; targetId: string };

/** 좋아요 버튼 (누른 사람 수 표시) */
export function LikeButton({ targetType, targetId }: TargetProps) {
  const [likeState, setLikeState] = useState<LikeState>({
    likeCount: 0,
    hasLiked: false,
  });
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    fetchLikeStateApi(targetType, targetId)
      .then(setLikeState)
      .catch(() => {});
  }, [targetType, targetId]);

  const handleToggle = async () => {
    if (isPending) return;
    setIsPending(true);
    try {
      setLikeState(await toggleLikeApi(targetType, targetId, likeState));
    } catch (error) {
      alert((error as Error).message);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Button
      aria-pressed={likeState.hasLiked}
      className="font-semibold"
      color="primary"
      isDisabled={isPending}
      radius="full"
      size="sm"
      startContent={
        likeState.hasLiked ? (
          <HandThumbUpSolidIcon className="size-4" />
        ) : (
          <HandThumbUpIcon className="size-4" />
        )
      }
      variant={likeState.hasLiked ? "solid" : "flat"}
      onPress={handleToggle}
    >
      좋아요 {likeState.likeCount > 0 && likeState.likeCount}
    </Button>
  );
}

/** 댓글 목록 + 쓰기 칸. 본인 댓글은 본인이, 모든 댓글은 관리자가 지울 수 있다. */
export function CommentSection({
  targetType,
  targetId,
  onCountChange,
}: TargetProps & { onCountChange?: (count: number) => void }) {
  const [commentList, setCommentList] = useState<PostComment[]>([]);
  const [content, setContent] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [myUserId, setMyUserId] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    setMyUserId(getMyUserId());
    setIsAdmin(isAdminSession());
    fetchCommentListApi(targetType, targetId)
      .then(setCommentList)
      .catch((error: Error) => setErrorMessage(error.message))
      .finally(() => setIsLoading(false));
  }, [targetType, targetId]);

  const updateList = (nextList: PostComment[]) => {
    setCommentList(nextList);
    onCountChange?.(nextList.length);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const text = content.trim();

    if (!text || isSaving) return;
    setIsSaving(true);
    try {
      const comment = await createCommentApi(targetType, targetId, text);

      updateList([...commentList, comment]);
      setContent("");
    } catch (error) {
      alert((error as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (comment: PostComment) => {
    if (!confirm("이 댓글을 지울까요?")) return;
    try {
      await deleteCommentApi(comment.id);
      updateList(commentList.filter((item) => item.id !== comment.id));
    } catch (error) {
      alert((error as Error).message);
    }
  };

  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-1 text-sm font-semibold">
        <ChatBubbleOvalLeftIcon className="size-4" />
        댓글 {commentList.length > 0 && commentList.length}
      </h3>

      {isLoading && (
        <div className="flex justify-center py-4">
          <Spinner size="sm" />
        </div>
      )}
      {errorMessage && (
        <p className="text-xs text-color_error">{errorMessage}</p>
      )}
      {!isLoading && !errorMessage && commentList.length === 0 && (
        <p className="text-xs text-default-400">첫 댓글을 남겨 주세요.</p>
      )}

      {commentList.length > 0 && (
        <ul className="flex flex-col gap-3">
          {commentList.map((comment) => {
            const canDelete =
              isAdmin || (Boolean(myUserId) && comment.userId === myUserId);

            return (
              <li key={comment.id} className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-default-500">
                    <span className="font-semibold text-foreground">
                      {comment.author}
                    </span>{" "}
                    · {getRelativeTime(comment.createdAt)}
                  </p>
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {comment.content}
                  </p>
                </div>
                {canDelete && (
                  <button
                    aria-label="댓글 지우기"
                    className="p-1 text-default-400 hover:text-danger"
                    type="button"
                    onClick={() => handleDelete(comment)}
                  >
                    <TrashIcon className="size-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <form className="flex items-end gap-2" onSubmit={handleSubmit}>
        <Textarea
          aria-label="댓글"
          maxLength={COMMENT_MAX_LENGTH}
          maxRows={4}
          minRows={1}
          placeholder="댓글을 남겨 주세요"
          size="sm"
          value={content}
          onValueChange={setContent}
        />
        <Button
          color="primary"
          isDisabled={!content.trim()}
          isLoading={isSaving}
          size="sm"
          type="submit"
        >
          등록
        </Button>
      </form>
    </section>
  );
}

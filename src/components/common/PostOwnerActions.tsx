"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@heroui/react";
import { PencilSquareIcon, TrashIcon } from "@heroicons/react/24/outline";

type Props = {
  /** "글", "사진" 처럼 지울 때 물어보는 말에 넣는 이름 */
  label: string;
  canEdit: boolean;
  canDelete: boolean;
  /** 고치는 화면 주소. 같은 화면에서 고치면 onEdit 을 쓴다. */
  editHref?: string;
  onEdit?: () => void;
  onDelete: () => Promise<void>;
};

/** 내 글에만 보이는 수정 · 삭제 버튼 (관리자에게는 삭제만 보인다) */
export default function PostOwnerActions({
  label,
  canEdit,
  canDelete,
  editHref,
  onEdit,
  onDelete,
}: Props) {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!canEdit && !canDelete) return null;

  const handleDelete = async () => {
    if (
      !confirm(`이 ${label}을 지울까요? 댓글도 함께 지워지고 되돌릴 수 없어요.`)
    ) {
      return;
    }
    setIsDeleting(true);
    try {
      await onDelete();
    } catch (error) {
      alert((error as Error).message);
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      {canEdit && (
        <Button
          radius="full"
          size="sm"
          startContent={<PencilSquareIcon className="size-4" />}
          variant="light"
          {...(editHref ? { as: Link, href: editHref } : { onPress: onEdit })}
        >
          수정
        </Button>
      )}
      {canDelete && (
        <Button
          color="danger"
          isLoading={isDeleting}
          radius="full"
          size="sm"
          startContent={isDeleting ? null : <TrashIcon className="size-4" />}
          variant="light"
          onPress={handleDelete}
        >
          삭제
        </Button>
      )}
    </div>
  );
}

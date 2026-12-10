"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Spinner } from "@heroui/react";

import {
  Note,
  fetchNoteApi,
  getMyUserId,
  getNoteUpdatedLabel,
} from "@/apis/noteApi";
import BoardHeader from "@/components/board/BoardHeader";
import NoteEditor from "@/components/notes/NoteEditor";
import NotePageCanvas from "@/components/notes/NotePageCanvas";

export default function NoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [note, setNote] = useState<Note | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchNoteApi(id)
      .then((result) => {
        setNote(result);
        if (!result)
          setError("노트를 찾을 수 없거나 볼 수 있는 권한이 없어요.");
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "노트를 불러오지 못했어요."),
      )
      .finally(() => setIsLoading(false));
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  if (!note) {
    return (
      <div>
        <BoardHeader backHref="/notes" title="필기 노트" />
        <p className="py-20 text-center text-sm text-default-500">{error}</p>
      </div>
    );
  }

  if (note.ownerId === getMyUserId()) return <NoteEditor note={note} />;

  // 공유받은 노트: 보기 전용
  return (
    <div className="pb-10">
      <BoardHeader backHref="/notes?tab=shared" title={note.title} />
      <p className="text-xs text-default-500">
        {note.ownerName || "회원"}님이 공유한 노트 · 보기 전용 ·{" "}
        {getNoteUpdatedLabel(note.updatedAt)}
      </p>
      <div className="mx-auto mt-4 flex max-w-3xl flex-col gap-6">
        {note.pages.map((page, index) => (
          <div key={index}>
            <NotePageCanvas
              background={note.background}
              editable={false}
              page={page}
              pageIndex={index}
            />
            <p className="mt-1 px-1 text-xs text-default-400">
              {index + 1} / {note.pages.length}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

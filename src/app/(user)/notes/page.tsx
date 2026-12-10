"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner,
} from "@heroui/react";
import { PlusIcon, TrashIcon, UsersIcon } from "@heroicons/react/24/outline";

import {
  NoteBackground,
  NoteSummary,
  createNoteApi,
  deleteNoteApi,
  fetchMyNoteListApi,
  fetchSharedNoteListApi,
  getNoteUpdatedLabel,
  isNoteConnected,
} from "@/apis/noteApi";
import PageHeader from "@/components/common/PageHeader";
import {
  BACKGROUND_LABEL,
  drawBackground,
} from "@/components/notes/noteRender";

type Tab = "mine" | "shared";

const SCOPE_BADGE: Record<string, string> = {
  members: "회원 공유",
  department: "부서 공유",
  all: "전체 공유",
};

function BackgroundSample({ background }: { background: NoteBackground }) {
  return (
    <canvas
      ref={(canvas) => {
        const ctx = canvas?.getContext("2d");

        if (!canvas || !ctx) return;
        canvas.width = 120;
        canvas.height = 170;
        ctx.setTransform(0.12, 0, 0, 0.12, 0, 0);
        drawBackground(ctx, background);
      }}
      className="h-[85px] w-[60px] rounded border border-default-200"
    />
  );
}

function NoteCard({
  note,
  showOwner,
  onDelete,
}: {
  note: NoteSummary;
  showOwner: boolean;
  onDelete?: () => void;
}) {
  return (
    <div className="group relative">
      <Link className="block" href={`/notes/${note.id}`}>
        <div
          className="overflow-hidden rounded-lg bg-white shadow-md ring-1 ring-black/5"
          style={{ aspectRatio: "1000 / 1414" }}
        >
          {note.thumbnail ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt=""
              className="size-full object-cover"
              src={note.thumbnail}
            />
          ) : (
            <div className="flex size-full items-center justify-center text-xs text-default-300">
              빈 노트
            </div>
          )}
        </div>
        <p className="mt-2 truncate text-sm font-semibold">{note.title}</p>
        <p className="truncate text-[11px] text-default-400">
          {showOwner ? `${note.ownerName || "회원"} · ` : ""}
          {note.pageCount}쪽 · {getNoteUpdatedLabel(note.updatedAt)}
        </p>
      </Link>
      {!showOwner && SCOPE_BADGE[note.shareScope] && (
        <span className="absolute left-1.5 top-1.5 flex items-center gap-0.5 rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-semibold text-white">
          <UsersIcon className="size-3" />
          {SCOPE_BADGE[note.shareScope]}
        </span>
      )}
      {onDelete && (
        <button
          aria-label="노트 지우기"
          className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1.5 text-default-500 shadow hover:text-color_error"
          type="button"
          onClick={onDelete}
        >
          <TrashIcon className="size-4" />
        </button>
      )}
    </div>
  );
}

export default function NoteListPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("mine");
  const [myList, setMyList] = useState<NoteSummary[] | null>(null);
  const [sharedList, setSharedList] = useState<NoteSummary[] | null>(null);
  const [error, setError] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBackground, setNewBackground] = useState<NoteBackground>("lined");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "shared") {
      setTab("shared");
    }
    fetchMyNoteListApi()
      .then(setMyList)
      .catch((e) => {
        setMyList([]);
        setError(e instanceof Error ? e.message : "노트를 불러오지 못했어요.");
      });
    fetchSharedNoteListApi()
      .then(setSharedList)
      .catch(() => setSharedList([]));
  }, []);

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      const id = await createNoteApi({
        title: newTitle,
        background: newBackground,
      });

      router.push(`/notes/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "노트를 만들지 못했어요.");
      setIsCreating(false);
      setIsCreateOpen(false);
    }
  };

  const handleDelete = async (note: NoteSummary) => {
    if (!window.confirm(`'${note.title}' 노트를 지울까요? 되돌릴 수 없어요.`))
      return;
    try {
      await deleteNoteApi(note.id);
      setMyList((prev) => prev?.filter((item) => item.id !== note.id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "노트를 지우지 못했어요.");
    }
  };

  const list = tab === "mine" ? myList : sharedList;

  return (
    <div className="pb-6">
      <div className="flex items-center justify-between">
        <PageHeader
          description="펜슬이나 손가락으로 쓰고, 원하는 사람과 나눠요."
          title="필기 노트"
        />
        <Button
          color="primary"
          radius="full"
          size="sm"
          startContent={<PlusIcon className="size-4" />}
          onPress={() => {
            setNewTitle("");
            setIsCreateOpen(true);
          }}
        >
          새 노트
        </Button>
      </div>

      {!isNoteConnected && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-200">
          체험 모드예요. 노트가 이 기기에만 저장되고 공유한 노트도 다른
          사람에게는 보이지 않아요.
        </p>
      )}

      <div className="mt-4 flex rounded-full bg-default-100 p-0.5 text-sm">
        {(
          [
            ["mine", "내 노트"],
            ["shared", "공유받은 노트"],
          ] as [Tab, string][]
        ).map(([value, label]) => (
          <button
            key={value}
            className={clsx(
              "flex-1 rounded-full py-2 font-semibold",
              tab === value
                ? "bg-white text-blue-600 shadow dark:bg-slate-700 dark:text-blue-300"
                : "text-default-500",
            )}
            type="button"
            onClick={() => setTab(value)}
          >
            {label}
            {value === "shared" && sharedList?.length
              ? ` ${sharedList.length}`
              : ""}
          </button>
        ))}
      </div>

      {error && <p className="mt-3 text-xs text-color_error">{error}</p>}

      {list === null ? (
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      ) : list.length === 0 ? (
        <p className="py-20 text-center text-sm text-default-400">
          {tab === "mine"
            ? "아직 노트가 없어요. '새 노트'로 시작해 보세요."
            : "아직 공유받은 노트가 없어요."}
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {list.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              showOwner={tab === "shared"}
              onDelete={tab === "mine" ? () => handleDelete(note) : undefined}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={isCreateOpen}
        placement="center"
        onClose={() => setIsCreateOpen(false)}
      >
        <ModalContent>
          <ModalHeader>새 노트</ModalHeader>
          <ModalBody className="gap-4">
            <Input
              label="제목"
              maxLength={60}
              placeholder="제목 없는 노트"
              value={newTitle}
              onValueChange={setNewTitle}
            />
            <div>
              <p className="mb-2 text-sm text-default-600">속지</p>
              <div className="flex gap-3">
                {(Object.keys(BACKGROUND_LABEL) as NoteBackground[]).map(
                  (value) => (
                    <button
                      key={value}
                      className={clsx(
                        "flex flex-col items-center gap-1 rounded-xl p-1.5",
                        newBackground === value
                          ? "bg-blue-50 ring-2 ring-blue-500 dark:bg-blue-900/30"
                          : "",
                      )}
                      type="button"
                      onClick={() => setNewBackground(value)}
                    >
                      <BackgroundSample background={value} />
                      <span className="text-xs">{BACKGROUND_LABEL[value]}</span>
                    </button>
                  ),
                )}
              </div>
            </div>
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={() => setIsCreateOpen(false)}>
              취소
            </Button>
            <Button
              color="primary"
              isLoading={isCreating}
              onPress={handleCreate}
            >
              만들기
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </div>
  );
}

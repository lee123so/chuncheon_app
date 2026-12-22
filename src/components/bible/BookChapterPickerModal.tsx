"use client";

import { Key, useEffect, useState } from "react";
import clsx from "clsx";
import {
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
  Tab,
  Tabs,
} from "@heroui/react";
import { ChevronLeftIcon } from "@heroicons/react/24/outline";

import { BIBLE_BOOKS, BibleBook, getBibleBook } from "@/data/bibleBooks";

export type BookChapterPickerProps = {
  isOpen: boolean;
  bookId: number;
  chapter: number;
  onClose: () => void;
  onSelect: (bookId: number, chapter: number) => void;
};

/** 책 → 장 순서로 고르는 창 */
export default function BookChapterPickerModal({
  isOpen,
  bookId,
  chapter,
  onClose,
  onSelect,
}: BookChapterPickerProps) {
  const [testament, setTestament] = useState<BibleBook["testament"]>("old");
  const [pickedBook, setPickedBook] = useState<BibleBook | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPickedBook(null);
    setTestament(getBibleBook(bookId)?.testament ?? "old");
  }, [isOpen, bookId]);

  return (
    <Modal
      isOpen={isOpen}
      placement="center"
      scrollBehavior="inside"
      size="lg"
      onClose={onClose}
    >
      <ModalContent>
        <ModalHeader className="flex items-center gap-2">
          {pickedBook ? (
            <>
              <button
                aria-label="책 다시 고르기"
                className="-ml-1 rounded-full p-1 text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5"
                type="button"
                onClick={() => setPickedBook(null)}
              >
                <ChevronLeftIcon className="size-5" />
              </button>
              {pickedBook.name}
            </>
          ) : (
            "성경 고르기"
          )}
        </ModalHeader>
        <ModalBody className="pb-6">
          {!pickedBook ? (
            <>
              <Tabs
                fullWidth
                aria-label="구약 신약"
                selectedKey={testament}
                size="sm"
                onSelectionChange={(key: Key) =>
                  setTestament(key as BibleBook["testament"])
                }
              >
                <Tab key="old" title="구약 39권" />
                <Tab key="new" title="신약 27권" />
              </Tabs>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {BIBLE_BOOKS.filter((b) => b.testament === testament).map(
                  (book) => (
                    <button
                      key={book.id}
                      className={clsx(
                        "rounded-xl px-1 py-2.5 text-sm transition-colors",
                        book.id === bookId
                          ? "bg-primary font-bold text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-content2 dark:text-gray-200 dark:hover:bg-content3",
                      )}
                      type="button"
                      onClick={() =>
                        book.chapters === 1
                          ? onSelect(book.id, 1)
                          : setPickedBook(book)
                      }
                    >
                      {book.name}
                    </button>
                  ),
                )}
              </div>
            </>
          ) : (
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
              {Array.from({ length: pickedBook.chapters }, (_, i) => i + 1).map(
                (c) => (
                  <button
                    key={c}
                    className={clsx(
                      "rounded-xl py-2.5 text-sm transition-colors",
                      pickedBook.id === bookId && c === chapter
                        ? "bg-primary font-bold text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-content2 dark:text-gray-200 dark:hover:bg-content3",
                    )}
                    type="button"
                    onClick={() => onSelect(pickedBook.id, c)}
                  >
                    {c}
                  </button>
                ),
              )}
            </div>
          )}
        </ModalBody>
      </ModalContent>
    </Modal>
  );
}

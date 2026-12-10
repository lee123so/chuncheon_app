"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";

import PageHeader from "@/components/common/PageHeader";
import BibleReader from "@/components/bible/BibleReader";
import {
  BibleLocation,
  parseBibleReference,
  passageToText,
  setMannaVerseDraft,
} from "@/apis/bibleApi";

export default function BibleReadPage() {
  const router = useRouter();
  const [initial, setInitial] = useState<
    (BibleLocation & { verses?: number[] }) | undefined | null
  >(null);
  const [toast, setToast] = useState("");

  // /bible/read?ref=요3:16 처럼 들어오면 그 구절을 펼친다.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    const passage = ref ? parseBibleReference(ref) : null;

    setInitial(
      passage
        ? {
            bookId: passage.book.id,
            chapter: passage.chapter,
            verses: passage.verses,
          }
        : undefined,
    );
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 1800);

    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div>
      <PageHeader description="개역한글 성경" title="성경 읽기" />

      <div className="mx-auto max-w-2xl py-4">
        {initial !== null && (
          <BibleReader
            rememberLocation
            initialLocation={initial}
            renderActions={(passage, clear) => (
              <>
                <Button
                  radius="full"
                  size="sm"
                  variant="flat"
                  onPress={async () => {
                    const text = await passageToText(passage);

                    try {
                      await navigator.clipboard.writeText(text);
                      setToast("복사했어요");
                    } catch {
                      setToast("복사하지 못했어요");
                    }
                    clear();
                  }}
                >
                  복사
                </Button>
                {typeof navigator !== "undefined" && "share" in navigator && (
                  <Button
                    radius="full"
                    size="sm"
                    variant="flat"
                    onPress={async () => {
                      const text = await passageToText(passage);

                      navigator.share({ text }).catch(() => undefined);
                    }}
                  >
                    공유
                  </Button>
                )}
                <Button
                  color="primary"
                  radius="full"
                  size="sm"
                  onPress={async () => {
                    setMannaVerseDraft(await passageToText(passage));
                    router.push("/bible");
                  }}
                >
                  만나에 담기
                </Button>
              </>
            )}
          />
        )}
      </div>

      {toast && (
        <div className="fixed inset-x-0 top-6 z-50 flex justify-center">
          <span className="rounded-full bg-gray-900/90 px-4 py-2 text-sm text-white shadow">
            {toast}
          </span>
        </div>
      )}
    </div>
  );
}

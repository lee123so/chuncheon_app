"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
  Textarea,
} from "@heroui/react";
import { BookOpenIcon, ChevronRightIcon } from "@heroicons/react/24/outline";

import PageHeader from "@/components/common/PageHeader";
import BibleReader from "@/components/bible/BibleReader";
import Section from "@/components/ui/Section";
import { todayMeditation } from "@/data/sample";
import {
  MANNA_CONTENT_MAX_LENGTH,
  MannaEntry,
  MannaRank,
  MyMannaStats,
  fetchMannaRankingApi,
  fetchMyMannaListApi,
  fetchMyMannaStatsApi,
  getMannaTodayKey,
  saveTodayMannaApi,
} from "@/apis/mannaApi";
import { passageToText, takeMannaVerseDraft } from "@/apis/bibleApi";

export default function BiblePage() {
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [entryList, setEntryList] = useState<MannaEntry[]>([]);
  const [ranking, setRanking] = useState<MannaRank[]>([]);
  const [myStats, setMyStats] = useState<MyMannaStats | null>(null);
  const [verseModalOpen, setVerseModalOpen] = useState(false);
  const noteRef = useRef(note);

  noteRef.current = note;

  /** 고른 성경 구절을 만나 글 끝에 붙인다. */
  const appendVerse = (text: string) => {
    const prev = noteRef.current;
    const next = prev.trim() ? `${prev.trimEnd()}\n\n${text}` : text;

    if (next.length > MANNA_CONTENT_MAX_LENGTH) {
      setError(
        `만나는 ${MANNA_CONTENT_MAX_LENGTH}자까지 쓸 수 있어요. 구절을 조금 줄여 주세요.`,
      );

      return;
    }
    noteRef.current = `${next}\n\n`;
    setNote(noteRef.current);
    setSaved(false);
    setError("");
  };

  const loadRanking = () => {
    fetchMannaRankingApi(5)
      .then(setRanking)
      .catch(() => setRanking([]));
    fetchMyMannaStatsApi()
      .then(setMyStats)
      .catch(() => setMyStats(null));
  };

  useEffect(() => {
    // 성경 읽기 화면에서 "만나에 담기"로 넘어온 구절
    const verseDraft = takeMannaVerseDraft();

    fetchMyMannaListApi()
      .then((list) => {
        setEntryList(list);
        const today = list.find((entry) => entry.date === getMannaTodayKey());

        if (today) {
          noteRef.current = today.content;
          setNote(today.content);
          setSaved(true);
        }
      })
      .catch(() => setEntryList([]))
      .finally(() => {
        if (verseDraft) appendVerse(verseDraft);
      });
    loadRanking();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const entry = await saveTodayMannaApi(note);

      setEntryList((list) => [
        entry,
        ...list.filter((item) => item.date !== entry.date),
      ]);
      setSaved(true);
      loadRanking();
    } catch (e) {
      setError(e instanceof Error ? e.message : "만나를 저장하지 못했어요.");
    } finally {
      setSaving(false);
    }
  };

  const pastList = entryList.filter(
    (entry) => entry.date !== getMannaTodayKey(),
  );

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <PageHeader
          description="오늘 하루를 만나로 시작해요."
          title="오늘의 만나"
        />
        <Button
          as={Link}
          endContent={<ChevronRightIcon className="size-4" />}
          href="/bible/read"
          radius="full"
          size="sm"
          startContent={<BookOpenIcon className="size-4" />}
          variant="flat"
        >
          성경 읽기
        </Button>
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-8">
        <div>
          <Section>
            <Card className="w-full px-2">
              <CardHeader className="flex flex-col items-start pb-0">
                <span className="pt-2 text-xs text-color_text_highlight">
                  {todayMeditation.date.replaceAll("-", ".")} ·{" "}
                  {todayMeditation.reference}
                </span>
                <p className="text-lg font-bold text-gray-800 dark:text-gray-50">
                  {todayMeditation.title}
                </p>
              </CardHeader>
              <CardBody className="flex flex-col gap-3">
                <blockquote className="rounded-2xl bg-gray-100 p-3 text-sm leading-relaxed text-gray-700 dark:bg-slate-800 dark:text-gray-200">
                  {todayMeditation.verse}
                </blockquote>
                <p className="text-sm text-color_text_sub dark:text-gray-300">
                  {todayMeditation.summary}
                </p>
              </CardBody>
            </Card>
          </Section>

          <Section>
            <Card className="w-full">
              <CardBody>
                <Textarea
                  label="나의 만나"
                  maxLength={MANNA_CONTENT_MAX_LENGTH}
                  minRows={3}
                  placeholder="오늘 말씀에서 받은 마음을 적어 보세요."
                  value={note}
                  onValueChange={(v) => {
                    setNote(v);
                    setSaved(false);
                  }}
                />
              </CardBody>
              <CardFooter className="flex-wrap items-center justify-between gap-2 pt-0">
                <Button
                  radius="full"
                  size="sm"
                  startContent={<BookOpenIcon className="size-4" />}
                  variant="flat"
                  onPress={() => setVerseModalOpen(true)}
                >
                  성경 구절 넣기
                </Button>
                <span className="flex-1 text-xs text-danger">
                  {error && (
                    <>
                      {error}{" "}
                      {error.includes("로그인") && (
                        <Link className="underline" href="/auth/login">
                          로그인
                        </Link>
                      )}
                    </>
                  )}
                </span>
                <Button
                  color={saved ? "success" : "primary"}
                  isDisabled={!note.trim() || saved}
                  isLoading={saving}
                  radius="full"
                  size="sm"
                  onPress={handleSave}
                >
                  {saved ? "오늘 만나 완료" : "만나 남기기"}
                </Button>
              </CardFooter>
            </Card>
          </Section>
        </div>

        <div>
          <Section>
            <div className="flex items-center justify-between py-2">
              <p className="text-sm font-semibold text-color_text_sub dark:text-color_light">
                만나 랭킹
              </p>
              {myStats && (
                <span className="text-xs text-color_text_highlight">
                  나: {myStats.count}회
                  {myStats.rank ? ` · ${myStats.rank}위` : ""}
                </span>
              )}
            </div>
            <Card className="w-full">
              <CardBody>
                {ranking.length === 0 ? (
                  <p className="py-2 text-sm text-default-500">
                    아직 만나를 남긴 사람이 없어요. 첫 번째가 되어 보세요!
                  </p>
                ) : (
                  <ol className="flex flex-col">
                    {ranking.map((item) => (
                      <li
                        key={item.memberId}
                        className="flex items-center justify-between py-1.5 text-sm"
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-6 font-bold text-[#005197] dark:text-blue-300">
                            {item.rank}
                          </span>
                          {item.name}
                          {item.sex
                            ? item.sex === "male"
                              ? " 형제"
                              : " 자매"
                            : ""}
                        </span>
                        <span className="text-xs text-color_text_highlight">
                          {item.count}회
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </CardBody>
            </Card>
          </Section>

          <Section>
            <p className="py-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
              지난 만나
            </p>
            <Card className="w-full">
              <CardBody>
                {pastList.length === 0 ? (
                  <p className="py-2 text-sm text-default-500">
                    오늘부터 만나를 남기면 여기에 모여요.
                  </p>
                ) : (
                  <ul className="flex flex-col">
                    {pastList.map((m) => (
                      <li key={m.id} className="flex items-center gap-2 py-2">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gray-100 dark:bg-slate-800">
                          <BookOpenIcon className="size-6 text-[#005197] dark:text-gray-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-1 text-sm text-gray-800 dark:text-gray-50">
                            {m.content}
                          </p>
                          <span className="text-xs font-light text-color_text_highlight">
                            {m.date.replaceAll("-", ".")}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>
          </Section>
        </div>
      </div>

      <Modal
        isOpen={verseModalOpen}
        placement="center"
        scrollBehavior="inside"
        size="2xl"
        onClose={() => setVerseModalOpen(false)}
      >
        <ModalContent>
          <ModalHeader className="flex flex-col">
            성경 구절 넣기
            <span className="text-xs font-normal text-gray-400">
              넣을 절을 눌러 고른 뒤 아래 버튼을 눌러 주세요.
            </span>
          </ModalHeader>
          <ModalBody className="pb-0">
            {verseModalOpen && (
              <BibleReader
                inline
                renderActions={(passage) => (
                  <Button
                    color="primary"
                    radius="full"
                    size="sm"
                    onPress={async () => {
                      appendVerse(await passageToText(passage));
                      setVerseModalOpen(false);
                    }}
                  >
                    이 구절 넣기
                  </Button>
                )}
              />
            )}
          </ModalBody>
        </ModalContent>
      </Modal>
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Textarea,
} from "@heroui/react";
import { BookOpenIcon } from "@heroicons/react/24/outline";

import PageHeader from "@/components/common/PageHeader";
import Section from "@/components/ui/Section";
import { recentMeditations, todayMeditation } from "@/data/sample";

export default function BiblePage() {
  // 백엔드 연결 전이라 작성한 묵상은 저장되지 않아요.
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);

  return (
    <div>
      <PageHeader
        description="오늘 하루를 만나로 시작해요."
        title="만나 묵상"
      />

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
                  label="나의 묵상"
                  minRows={3}
                  placeholder="오늘 말씀에서 받은 마음을 적어 보세요."
                  value={note}
                  onValueChange={(v) => {
                    setNote(v);
                    setSaved(false);
                  }}
                />
              </CardBody>
              <CardFooter className="justify-end pt-0">
                <Button
                  color={saved ? "success" : "primary"}
                  isDisabled={!note.trim()}
                  radius="full"
                  size="sm"
                  onPress={() => setSaved(true)}
                >
                  {saved ? "작성 완료" : "묵상 남기기"}
                </Button>
              </CardFooter>
            </Card>
          </Section>
        </div>

        <Section>
          <p className="py-2 text-sm font-semibold text-color_text_sub dark:text-color_light">
            지난 묵상
          </p>
          <Card className="w-full">
            <CardBody>
              <ul className="flex flex-col">
                {recentMeditations.map((m) => (
                  <li key={m.date} className="flex items-center gap-2 py-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gray-100 dark:bg-slate-800">
                      <BookOpenIcon className="size-6 text-[#005197] dark:text-gray-400" />
                    </div>
                    <div>
                      <p className="line-clamp-1 text-sm text-gray-800 dark:text-gray-50">
                        {m.title}
                      </p>
                      <span className="text-xs font-light text-color_text_highlight">
                        {m.date.replaceAll("-", ".")} · {m.reference}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </Section>
      </div>
    </div>
  );
}

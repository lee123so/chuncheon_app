"use client";

import { FormEvent, useMemo, useState } from "react";
import {
  Button,
  Card,
  CardBody,
  Chip,
  Input,
  Select,
  SelectItem,
  Switch,
  Textarea,
} from "@heroui/react";

import {
  adminDelete,
  adminInsert,
  adminSelect,
  adminUpdate,
  eq,
  formatDate,
  getTodayKey,
} from "@/apis/adminApi";
import {
  SCHEDULE_CATEGORY_LIST,
  ScheduleCategory,
  ScheduleEventRow,
  getScheduleCategoryLabel,
} from "@/apis/scheduleApi";
import {
  AdminListState,
  AdminTitle,
  Notice,
  confirmAction,
  useAdminData,
} from "@/components/admin/AdminUi";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

const getWeekday = (date: string) =>
  WEEKDAYS[new Date(`${date}T00:00:00`).getDay()];

const getEmptyForm = () => ({
  id: "",
  title: "",
  eventDate: getTodayKey(),
  startTime: "",
  place: "",
  category: "모임" as ScheduleCategory,
  memo: "",
  /** 같은 일정을 매주 반복해서 몇 번 만들지 (새로 만들 때만) */
  repeatWeeks: 1,
});

const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00`);

  d.setDate(d.getDate() + days);

  return d.toLocaleDateString("sv-SE");
};

const loadEventList = () =>
  adminSelect<ScheduleEventRow>(
    "schedule_events",
    "select=*&order=event_date.asc,start_time.asc",
  );

export default function AdminSchedulePage() {
  const { data, isLoading, errorMessage, reload } = useAdminData<
    ScheduleEventRow[]
  >(loadEventList, []);
  const [form, setForm] = useState(getEmptyForm);
  const [isShowingPast, setIsShowingPast] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const today = getTodayKey();
  const visibleList = useMemo(
    () =>
      isShowingPast
        ? [...data].reverse()
        : data.filter((event) => event.event_date >= today),
    [data, isShowingPast, today],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setFormError("");
    setMessage("");
    const body = {
      title: form.title.trim(),
      start_time: form.startTime || null,
      place: form.place.trim() || null,
      category: form.category,
      memo: form.memo.trim() || null,
    };

    try {
      if (form.id) {
        await adminUpdate("schedule_events", eq("id", form.id), {
          ...body,
          event_date: form.eventDate,
        });
        setMessage("일정을 고쳤어요.");
      } else {
        const count = Math.min(Math.max(form.repeatWeeks, 1), 52);

        await adminInsert(
          "schedule_events",
          Array.from({ length: count }, (_, i) => ({
            ...body,
            event_date: addDays(form.eventDate, i * 7),
          })),
        );
        setMessage(
          count > 1
            ? `일정 ${count}개를 매주 반복으로 만들었어요.`
            : "일정을 추가했어요.",
        );
      }
      setForm(getEmptyForm());
      reload();
    } catch (error) {
      setFormError((error as Error).message);
    }
    setIsSaving(false);
  };

  const handleDelete = async (row: ScheduleEventRow) => {
    if (
      !confirmAction(
        `${formatDate(row.event_date)} '${row.title}' 일정을 지울까요?`,
      )
    ) {
      return;
    }
    try {
      await adminDelete("schedule_events", eq("id", row.id));
      setMessage("일정을 지웠어요.");
      reload();
    } catch (error) {
      setFormError((error as Error).message);
    }
  };

  return (
    <div className="pb-8 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
      <div>
        <AdminTitle
          description="여기서 만든 일정이 일정 탭 달력에 보여요."
          title={form.id ? "일정 고치기" : "일정 추가"}
        />
        <Card className="w-full">
          <CardBody>
            <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
              <Input
                isRequired
                label="일정 이름"
                maxLength={50}
                placeholder="예: 주일 말씀"
                value={form.title}
                onValueChange={(title) => setForm({ ...form, title })}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  isRequired
                  label="날짜"
                  type="date"
                  value={form.eventDate}
                  onValueChange={(eventDate) => setForm({ ...form, eventDate })}
                />
                <Input
                  label="시간 (비우면 종일)"
                  type="time"
                  value={form.startTime}
                  onValueChange={(startTime) => setForm({ ...form, startTime })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="장소"
                  maxLength={50}
                  value={form.place}
                  onValueChange={(place) => setForm({ ...form, place })}
                />
                <Select
                  disallowEmptySelection
                  label="분류"
                  selectedKeys={[form.category]}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      category: event.target.value as ScheduleCategory,
                    })
                  }
                >
                  {SCHEDULE_CATEGORY_LIST.map((category) => (
                    <SelectItem key={category}>
                      {getScheduleCategoryLabel(category)}
                    </SelectItem>
                  ))}
                </Select>
              </div>
              <Textarea
                description="일정 탭을 보는 누구에게나 보여요. 관리자끼리만 볼 내용은 적지 마세요."
                label="메모 (일정 탭에 보여요)"
                maxLength={500}
                minRows={2}
                value={form.memo}
                onValueChange={(memo) => setForm({ ...form, memo })}
              />
              {!form.id && (
                <Input
                  description="매주 같은 요일·시간에 반복되는 모임이면 횟수를 늘려요."
                  label="매주 반복 (횟수)"
                  max={52}
                  min={1}
                  type="number"
                  value={String(form.repeatWeeks)}
                  onValueChange={(value) =>
                    setForm({ ...form, repeatWeeks: Number(value) || 1 })
                  }
                />
              )}
              <Notice tone="error">{formError}</Notice>
              <Notice>{message}</Notice>
              <div className="flex gap-2">
                {form.id && (
                  <Button
                    className="flex-1"
                    variant="flat"
                    onPress={() => setForm(getEmptyForm())}
                  >
                    새로 만들기
                  </Button>
                )}
                <Button
                  className="flex-1"
                  color="primary"
                  isDisabled={!form.title.trim() || !form.eventDate}
                  isLoading={isSaving}
                  type="submit"
                >
                  {form.id ? "고친 내용 저장" : "일정 추가"}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>

      <div className="pt-6 lg:pt-0">
        <AdminTitle
          action={
            <Switch
              isSelected={isShowingPast}
              size="sm"
              onValueChange={setIsShowingPast}
            >
              지난 일정도 보기
            </Switch>
          }
          title={isShowingPast ? "전체 일정" : "다가오는 일정"}
        />
        <AdminListState
          emptyText="일정이 없어요. 일정이 하나도 없으면 앱에는 샘플 일정이 보여요."
          errorMessage={errorMessage}
          isEmpty={visibleList.length === 0}
          isLoading={isLoading}
        />
        <div className="flex flex-col gap-2">
          {visibleList.map((row) => (
            <Card key={row.id} className="w-full">
              <CardBody className="flex flex-row items-center gap-3">
                <div className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-gray-100 py-1.5 dark:bg-content2">
                  <span className="text-xs text-gray-500">
                    {Number(row.event_date.slice(5, 7))}월 (
                    {getWeekday(row.event_date)})
                  </span>
                  <span className="app-nav-title">
                    {Number(row.event_date.slice(8, 10))}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-semibold text-gray-800 dark:text-gray-50">
                      {row.title}
                    </p>
                    <Chip size="sm" variant="flat">
                      {getScheduleCategoryLabel(row.category)}
                    </Chip>
                  </div>
                  <span className="text-xs text-gray-400">
                    {row.start_time || "종일"}
                    {row.place ? ` · ${row.place}` : ""}
                  </span>
                </div>
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                  <Button
                    size="sm"
                    variant="light"
                    onPress={() => {
                      setForm({
                        id: row.id,
                        title: row.title,
                        eventDate: row.event_date,
                        startTime: row.start_time ?? "",
                        place: row.place ?? "",
                        category: row.category,
                        memo: row.memo ?? "",
                        repeatWeeks: 1,
                      });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    수정
                  </Button>
                  <Button
                    color="danger"
                    size="sm"
                    variant="light"
                    onPress={() => handleDelete(row)}
                  >
                    삭제
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

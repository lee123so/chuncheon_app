"use client";

import { FormEvent, useState } from "react";
import {
  Button,
  Card,
  CardBody,
  Checkbox,
  Chip,
  Input,
  Select,
  SelectItem,
  Textarea,
} from "@heroui/react";

import {
  adminDelete,
  adminInsert,
  adminSelect,
  adminUpdate,
  eq,
  formatDate,
} from "@/apis/adminApi";
import {
  PUSH_BODY_MAX_LENGTH,
  PUSH_TITLE_MAX_LENGTH,
  clip,
  sendAdminPushApi,
} from "@/apis/adminPushApi";
import {
  AdminListState,
  AdminTitle,
  Notice,
  confirmAction,
  useAdminData,
} from "@/components/admin/AdminUi";
import { NoticeCategory } from "@/data/sample";

type NoticeRow = {
  id: string;
  title: string;
  content: string | null;
  category: NoticeCategory;
  author: string;
  is_pinned: boolean;
  created_at: string;
};

const CATEGORY_LIST: NoticeCategory[] = ["공지", "행사", "회비", "봉사"];

const getEmptyForm = () => ({
  id: "",
  title: "",
  content: "",
  category: "공지" as NoticeCategory,
  author: "회장단",
  isPinned: false,
  shouldPush: false,
});

const loadNoticeList = () =>
  adminSelect<NoticeRow>(
    "notices",
    "select=*&order=is_pinned.desc,created_at.desc",
  );

export default function AdminNoticesPage() {
  const { data, isLoading, errorMessage, reload } = useAdminData<NoticeRow[]>(
    loadNoticeList,
    [],
  );
  const [form, setForm] = useState(getEmptyForm);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setFormError("");
    setMessage("");
    const body = {
      title: form.title.trim(),
      content: form.content.trim(),
      category: form.category,
      author: form.author.trim() || "회장단",
      is_pinned: form.isPinned,
    };

    try {
      if (form.id) {
        await adminUpdate("notices", eq("id", form.id), body);
      } else {
        await adminInsert("notices", body);
      }
      let pushText = "";

      if (form.shouldPush) {
        try {
          const result = await sendAdminPushApi({
            title: clip(
              `[${body.category}] ${body.title}`,
              PUSH_TITLE_MAX_LENGTH,
            ),
            body: clip(body.content, PUSH_BODY_MAX_LENGTH),
            url: "/notice",
          });

          pushText = ` 알림을 ${result.sent}대에 보냈어요.`;
        } catch (error) {
          pushText = ` (알림은 보내지 못했어요: ${(error as Error).message})`;
        }
      }
      setMessage(
        `${form.id ? "공지를 고쳤어요." : "공지를 올렸어요."}${pushText}`,
      );
      setForm(getEmptyForm());
      reload();
    } catch (error) {
      setFormError((error as Error).message);
    }
    setIsSaving(false);
  };

  const handleDelete = async (notice: NoticeRow) => {
    if (!confirmAction(`'${notice.title}' 공지를 지울까요?`)) return;
    try {
      await adminDelete("notices", eq("id", notice.id));
      setMessage("공지를 지웠어요.");
      reload();
    } catch (error) {
      setFormError((error as Error).message);
    }
  };

  const togglePin = async (notice: NoticeRow) => {
    try {
      await adminUpdate("notices", eq("id", notice.id), {
        is_pinned: !notice.is_pinned,
      });
      reload();
    } catch (error) {
      setFormError((error as Error).message);
    }
  };

  return (
    <div className="pb-8 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-8">
      <div>
        <AdminTitle
          description="여기서 올린 공지는 공지사항 화면과 홈에 바로 보여요."
          title={form.id ? "공지 고치기" : "공지 쓰기"}
        />
        <Card className="w-full">
          <CardBody>
            <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
              <div className="grid grid-cols-2 gap-3">
                <Select
                  disallowEmptySelection
                  label="분류"
                  selectedKeys={[form.category]}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      category: event.target.value as NoticeCategory,
                    })
                  }
                >
                  {CATEGORY_LIST.map((category) => (
                    <SelectItem key={category}>{category}</SelectItem>
                  ))}
                </Select>
                <Input
                  label="작성자"
                  maxLength={20}
                  value={form.author}
                  onValueChange={(author) => setForm({ ...form, author })}
                />
              </div>
              <Input
                isRequired
                label="제목"
                maxLength={100}
                value={form.title}
                onValueChange={(title) => setForm({ ...form, title })}
              />
              <Textarea
                label="내용"
                minRows={5}
                value={form.content}
                onValueChange={(content) => setForm({ ...form, content })}
              />
              <Checkbox
                isSelected={form.isPinned}
                onValueChange={(isPinned) => setForm({ ...form, isPinned })}
              >
                맨 위에 고정
              </Checkbox>
              <Checkbox
                isSelected={form.shouldPush}
                onValueChange={(shouldPush) => setForm({ ...form, shouldPush })}
              >
                저장하면서 푸시 알림도 보내기
              </Checkbox>
              <Notice tone="error">{formError}</Notice>
              <Notice>{message}</Notice>
              <div className="flex gap-2">
                {form.id && (
                  <Button
                    className="flex-1"
                    variant="flat"
                    onPress={() => setForm(getEmptyForm())}
                  >
                    새로 쓰기
                  </Button>
                )}
                <Button
                  className="flex-1"
                  color="primary"
                  isDisabled={!form.title.trim()}
                  isLoading={isSaving}
                  type="submit"
                >
                  {form.id ? "고친 내용 저장" : "공지 올리기"}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>

      <div className="pt-6 lg:pt-0">
        <AdminTitle
          title={`올린 공지 ${data.length ? `${data.length}개` : ""}`}
        />
        <AdminListState
          emptyText="아직 올린 공지가 없어요. 공지가 없으면 앱에는 샘플 공지가 보여요."
          errorMessage={errorMessage}
          isEmpty={data.length === 0}
          isLoading={isLoading}
        />
        <div className="flex flex-col gap-2">
          {data.map((notice) => (
            <Card key={notice.id} className="w-full">
              <CardBody className="gap-2">
                <div className="flex items-center gap-2">
                  {notice.is_pinned && (
                    <Chip color="danger" size="sm" variant="flat">
                      고정
                    </Chip>
                  )}
                  <Chip size="sm" variant="flat">
                    {notice.category}
                  </Chip>
                  <p className="min-w-0 flex-1 truncate font-semibold text-gray-800 dark:text-gray-50">
                    {notice.title}
                  </p>
                </div>
                {notice.content && (
                  <p className="line-clamp-2 whitespace-pre-line text-sm text-gray-500">
                    {notice.content}
                  </p>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">
                    {notice.author} · {formatDate(notice.created_at)}
                  </span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="light"
                      onPress={() => togglePin(notice)}
                    >
                      {notice.is_pinned ? "고정 해제" : "고정"}
                    </Button>
                    <Button
                      size="sm"
                      variant="light"
                      onPress={() => {
                        setForm({
                          id: notice.id,
                          title: notice.title,
                          content: notice.content ?? "",
                          category: notice.category,
                          author: notice.author,
                          isPinned: notice.is_pinned,
                          shouldPush: false,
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
                      onPress={() => handleDelete(notice)}
                    >
                      삭제
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

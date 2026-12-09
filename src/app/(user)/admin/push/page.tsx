"use client";

import { FormEvent, useState } from "react";
import {
  Button,
  Card,
  CardBody,
  Input,
  Select,
  SelectItem,
  Textarea,
} from "@heroui/react";

import {
  PUSH_BODY_MAX_LENGTH,
  PUSH_TITLE_MAX_LENGTH,
  sendAdminPushApi,
} from "@/apis/adminPushApi";
import { AdminTitle, Notice, confirmAction } from "@/components/admin/AdminUi";

/** 알림을 눌렀을 때 열 화면 */
const LINK_OPTION_LIST = [
  { url: "/home", label: "홈" },
  { url: "/notice", label: "공지사항" },
  { url: "/schedule", label: "일정" },
  { url: "/attendance", label: "출석" },
  { url: "/carpool", label: "차량" },
  { url: "/prayer", label: "기도부탁" },
  { url: "/board", label: "사진첩" },
  { url: "/channel", label: "부서 채널" },
];

export default function AdminPushPage() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [url, setUrl] = useState("/home");
  const [isSending, setIsSending] = useState(false);
  const [resultMessage, setResultMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!confirmAction("알림을 켠 모든 회원에게 지금 바로 보낼까요?")) return;
    setIsSending(true);
    setResultMessage("");
    setErrorMessage("");
    try {
      const result = await sendAdminPushApi({
        title: title.trim(),
        body: body.trim(),
        url,
      });

      setResultMessage(
        `${result.total}대 중 ${result.sent}대에 보냈어요.` +
          (result.removed
            ? ` (알림을 끈 ${result.removed}대는 목록에서 뺐어요)`
            : "") +
          (result.failed ? ` 실패 ${result.failed}대` : ""),
      );
      setTitle("");
      setBody("");
    } catch (error) {
      setErrorMessage((error as Error).message);
    }
    setIsSending(false);
  };

  return (
    <div className="max-w-xl pb-8">
      <AdminTitle
        description="알림을 켜 둔 모든 회원의 휴대폰으로 푸시 알림을 보내요."
        title="푸시 알림 보내기"
      />
      <Card className="w-full">
        <CardBody>
          <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
            <Input
              isRequired
              description={`${title.length}/${PUSH_TITLE_MAX_LENGTH}`}
              label="제목"
              maxLength={PUSH_TITLE_MAX_LENGTH}
              placeholder="예: 이번 주 토요교제 장소 변경"
              value={title}
              onValueChange={setTitle}
            />
            <Textarea
              description={`${body.length}/${PUSH_BODY_MAX_LENGTH}`}
              label="내용"
              maxLength={PUSH_BODY_MAX_LENGTH}
              minRows={3}
              value={body}
              onValueChange={setBody}
            />
            <Select
              disallowEmptySelection
              label="알림을 누르면 열 화면"
              selectedKeys={[url]}
              onChange={(event) => setUrl(event.target.value || "/home")}
            >
              {LINK_OPTION_LIST.map((option) => (
                <SelectItem key={option.url}>{option.label}</SelectItem>
              ))}
            </Select>
            <Notice>{resultMessage}</Notice>
            <Notice tone="error">{errorMessage}</Notice>
            <Button
              color="primary"
              isDisabled={!title.trim()}
              isLoading={isSending}
              type="submit"
            >
              알림 보내기
            </Button>
          </form>
        </CardBody>
      </Card>
      <p className="pt-3 text-xs text-color_text_highlight">
        회원이 내 정보 화면에서 알림을 켜야 받을 수 있어요. 아이폰은 홈 화면에
        앱을 추가한 뒤에만 알림을 받을 수 있어요.
      </p>
    </div>
  );
}

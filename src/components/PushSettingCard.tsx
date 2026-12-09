"use client";

import { Button, Card, CardBody } from "@heroui/react";
import { Switch } from "@heroui/switch";
import { useEffect, useState } from "react";

import {
  getPushStatus,
  PushStatus,
  showTestNotification,
  subscribePushApi,
  unsubscribePushApi,
} from "@/apis/pushApi";

const helpText: Record<PushStatus, string> = {
  unsupported: "이 브라우저에서는 알림을 받을 수 없어요.",
  "ios-needs-install":
    "아이폰은 사파리에서 '홈 화면에 추가'한 앱으로 열어야 알림을 켤 수 있어요. (iOS 16.4 이상)",
  denied: "알림이 차단되어 있어요. 기기 설정 > 알림에서 허용해 주세요.",
  off: "새 공지나 일정이 올라오면 알려 드려요.",
  on: "새 공지나 일정이 올라오면 알려 드려요.",
};

export default function PushSettingCard() {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getPushStatus()
      .then(setStatus)
      .catch(() => setStatus("unsupported"));
  }, []);

  const toggle = async (on: boolean) => {
    setIsBusy(true);
    setMessage("");
    try {
      if (on) await subscribePushApi();
      else await unsubscribePushApi();
    } catch (error) {
      setMessage((error as Error).message);
    }
    setStatus(await getPushStatus().catch(() => "unsupported" as const));
    setIsBusy(false);
  };

  const test = async () => {
    setMessage("");
    try {
      await showTestNotification();
    } catch (error) {
      setMessage((error as Error).message);
    }
  };

  const canToggle = status === "on" || status === "off";

  return (
    <Card className="w-full">
      <CardBody className="flex flex-col gap-2">
        <div className="flex flex-row items-center justify-between gap-3">
          <div>
            <p className="text-sm text-gray-800 dark:text-gray-50">푸시 알림</p>
            <span className="text-xs font-light text-color_text_highlight">
              {status ? helpText[status] : "확인하는 중이에요..."}
            </span>
          </div>
          <Switch
            aria-label="푸시 알림"
            className="shrink-0"
            color="success"
            isDisabled={!canToggle || isBusy}
            isSelected={status === "on"}
            size="lg"
            onValueChange={toggle}
          />
        </div>
        {status === "on" && (
          <Button size="sm" variant="flat" onPress={test}>
            이 기기로 시험 알림 보내기
          </Button>
        )}
        {message && <p className="text-xs text-danger">{message}</p>}
      </CardBody>
    </Card>
  );
}

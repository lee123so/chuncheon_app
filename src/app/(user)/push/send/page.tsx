import { redirect } from "next/navigation";

/** 알림 보내기는 관리자 화면으로 옮겼다. 예전 주소로 들어오면 그쪽으로 보낸다. */
export default function PushSendPage() {
  redirect("/admin/push");
}

import { redirect } from "next/navigation";

// 첫 화면은 바로 /home으로 보낸다.
// iOS 설치 안내 배너는 (user) 레이아웃에서 띄워서 /home에서도 보이게 한다.
export default function App() {
  redirect("/home");
}

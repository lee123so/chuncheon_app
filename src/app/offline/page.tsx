import RetryButton from "./RetryButton";

// 인터넷이 끊긴 상태에서 아직 저장해 두지 않은 화면을 열면 이 화면을 보여 준다.
// (서비스 워커가 미리 저장해 두었다가 꺼내 준다)
export default function OfflinePage() {
  return (
    <main
      className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" className="size-20" src="/icon192.png" />
      <h1 className="text-lg font-bold text-[#005197]">
        인터넷에 연결되어 있지 않아요
      </h1>
      <p className="text-sm text-gray-500">
        와이파이나 데이터 연결을 확인한 뒤 다시 시도해 주세요.
        <br />한 번 열어 본 화면은 연결이 없어도 볼 수 있어요.
      </p>
      <RetryButton />
    </main>
  );
}

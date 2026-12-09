import { isBoardConnected } from "@/apis/boardApi";

export default function DemoModeNotice() {
  if (isBoardConnected) return null;

  return (
    <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-200">
      체험 모드예요. 지금 만든 앨범과 사진은 이 기기에만 저장되고 다른
      사람에게는 보이지 않아요.
    </p>
  );
}

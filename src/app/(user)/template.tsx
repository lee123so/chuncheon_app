// 화면을 옮길 때마다 새로 그려져서, 앱처럼 부드럽게 나타나는 전환 효과를 준다.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="app-page-enter">{children}</div>;
}

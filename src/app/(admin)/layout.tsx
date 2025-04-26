export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex">
      <aside className="w-64 bg-gray-900 text-white p-4 hidden md:block">
        <h2 className="text-lg font-semibold">Admin Panel</h2>
        <nav>
          <ul>
            <li>
              <a className="block py-2" href="/admin/dashboard">
                대시보드
              </a>
            </li>
            <li>
              <a className="block py-2" href="/admin/users">
                사용자 관리
              </a>
            </li>
          </ul>
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}

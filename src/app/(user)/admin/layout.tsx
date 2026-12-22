"use client";

import AdminGate from "@/components/admin/AdminGate";
import AdminNav from "@/components/admin/AdminNav";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminGate>
      <AdminNav />
      {children}
    </AdminGate>
  );
}

"use client";

import BottomNav from "@/components/common/NavBar";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex">
      {/* <div>flex</div> */}
      <div className="max-w-md w-full  min-h-dvh p-4 relative bg-color_light dark:bg-gray-950">
        {children}
        {/* Footer */}
        <BottomNav />
      </div>
    </div>
  );
}

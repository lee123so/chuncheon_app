"use client";

import BottomNav from "@/components/common/NavBar";
import IosInstallBanner from "@/components/common/IosInstallBanner";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex">
      {/* <div>flex</div> */}
      <div className="max-w-md w-full  min-h-dvh p-4 relative ">
        {children}
        <IosInstallBanner />
        {/* Footer */}
        <BottomNav />
      </div>
    </div>
  );
}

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
      <div className="relative mx-auto min-h-dvh w-full max-w-md p-4 md:max-w-3xl md:px-8 lg:ml-60 lg:mr-auto lg:max-w-6xl lg:px-10 lg:py-8">
        {children}
        <IosInstallBanner />
        {/* Footer */}
        <BottomNav />
      </div>
    </div>
  );
}

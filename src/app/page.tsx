"use client";

import { redirect } from "next/navigation";
import { useState, useEffect } from "react";

const App = () => {
  const [showInstallMessage, setShowInstallMessage] = useState(false);

  // Detect if the device is iOS
  const isIos = () => {
    const userAgent =
      typeof window !== "undefined"
        ? window.navigator.userAgent.toLowerCase()
        : "";

    return /iphone|ipad|ipod/.test(userAgent);
  };

  // Detect if the app is in standalone mode
  const isInStandaloneMode = () => {
    return (
      typeof window !== "undefined" &&
      "standalone" in window.navigator &&
      (window.navigator as any).standalone
    );
  };

  useEffect(() => {
    if (isIos() && !isInStandaloneMode()) {
      setShowInstallMessage(true);
    }
    redirect("/home");
  }, []);

  return (
    <>
      {showInstallMessage && (
        <div className="fixed bottom-0 left-0 right-0 bg-blue-500 text-white text-center p-4">
          <p>
            설치하려면 Safari에서 공유 버튼을 눌러 &quot;홈 화면에 추가&quot;를
            선택하세요.(아이폰기준)++ddㅇㅇㅇㅇㅇㅇㅇ
          </p>
        </div>
      )}
    </>
  );
};

export default App;

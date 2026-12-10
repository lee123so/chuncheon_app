"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";

import { parseQrToken } from "@/apis/attendanceApi";

type Props = {
  /** 출석 QR 을 읽으면 한 번 불린다. */
  onToken: (token: string) => void;
};

/**
 * 휴대폰 카메라로 출석 QR 을 읽는 화면.
 * 아이폰(홈 화면에 추가한 앱 포함)·안드로이드 모두 되도록
 * 브라우저 기본 바코드 기능 대신 jsQR 로 영상 프레임을 직접 읽는다.
 */
export default function QrScanner({ onToken }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [hint, setHint] = useState("");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let frameId = 0;
    let isStopped = false;

    const tick = () => {
      if (isStopped || doneRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState >= 2 && video.videoWidth) {
        // 큰 영상은 줄여서 읽어야 오래된 휴대폰에서도 빠르다.
        const scale = Math.min(1, 640 / video.videoWidth);
        const width = Math.round(video.videoWidth * scale);
        const height = Math.round(video.videoHeight * scale);

        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d", { willReadFrequently: true });

        if (context) {
          context.drawImage(video, 0, 0, width, height);
          const code = jsQR(
            context.getImageData(0, 0, width, height).data,
            width,
            height,
            { inversionAttempts: "dontInvert" },
          );

          if (code?.data) {
            const token = parseQrToken(code.data);

            if (token) {
              doneRef.current = true;
              navigator.vibrate?.(80);
              onToken(token);

              return;
            }
            setHint("출석 QR 이 아니에요. 관리자 화면의 QR 을 비춰 주세요.");
          }
        }
      }
      frameId = requestAnimationFrame(tick);
    };

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMessage(
          "이 브라우저에서는 카메라를 쓸 수 없어요. 휴대폰 기본 카메라 앱으로 QR 을 찍어 주세요.",
        );

        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (isStopped) {
          stream.getTracks().forEach((track) => track.stop());

          return;
        }
        const video = videoRef.current;

        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
        }
        frameId = requestAnimationFrame(tick);
      } catch {
        setErrorMessage(
          "카메라를 켜지 못했어요. 설정에서 카메라 권한을 허용하거나, 휴대폰 기본 카메라 앱으로 QR 을 찍어 주세요.",
        );
      }
    };

    start();

    return () => {
      isStopped = true;
      cancelAnimationFrame(frameId);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onToken]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative aspect-square w-full max-w-sm overflow-hidden rounded-2xl bg-black">
        <video
          ref={videoRef}
          muted
          playsInline
          className="size-full object-cover"
        />
        {!errorMessage && (
          <div className="pointer-events-none absolute inset-[15%] rounded-2xl border-4 border-white/80" />
        )}
        {errorMessage && (
          <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white">
            {errorMessage}
          </p>
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" />
      <p className="text-center text-xs text-gray-500">
        {hint || "관리자 화면의 QR 을 네모 안에 비춰 주세요."}
      </p>
    </div>
  );
}

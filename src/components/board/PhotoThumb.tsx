"use client";

import Image from "next/image";
import { useState } from "react";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

type Props = {
  alt: string;
  src: string;
  /** 화면에서 차지하는 너비 (예: "(min-width: 768px) 25vw, 33vw") */
  sizes: string;
};

/**
 * 목록에 쓰는 작은 사진. 부모는 relative 이고 크기가 정해져 있어야 한다.
 * 원본(가로 1280px) 대신 화면 크기에 맞게 줄인 사진을 받아 목록이 빨리 뜬다.
 * 줄인 사진을 받지 못하면 원본을 보여 준다.
 */
export default function PhotoThumb({ alt, src, sizes }: Props) {
  const [failedSrc, setFailedSrc] = useState("");
  const canResize = Boolean(SUPABASE_URL) && src.startsWith(SUPABASE_URL);

  return (
    <Image
      fill
      alt={alt}
      className="object-cover"
      sizes={sizes}
      src={src}
      unoptimized={!canResize || failedSrc === src}
      onError={() => setFailedSrc(src)}
    />
  );
}

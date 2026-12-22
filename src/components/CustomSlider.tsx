"use client";

import type { CustomSliderProps } from "@/components/SwiperSlider";

import dynamic from "next/dynamic";
import { ComponentType } from "react";

// 슬라이더(swiper)는 용량이 커서 첫 화면을 먼저 띄운 뒤 따로 불러온다.
const SwiperSlider = dynamic(() => import("@/components/SwiperSlider"), {
  ssr: false,
}) as ComponentType<CustomSliderProps<any>>;

export default function CustomSlider<T>(props: CustomSliderProps<T>) {
  // 세로 슬라이더는 높이가 정해져 있으니, 불러오는 동안에도 자리를 차지하게 한다.
  return (
    <div className={props.direction === "vertical" ? props.customClass : ""}>
      <SwiperSlider {...props} />
    </div>
  );
}

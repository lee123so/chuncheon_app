import { Autoplay, Scrollbar, A11y } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { ComponentType, ReactElement, ReactNode } from "react";
import { SwiperProps } from "swiper/react";
// Import Swiper styles
import "swiper/css";

export interface CustomSliderProps<T> extends SwiperProps {
  data: T[]; // 데이터 배열
  direction?: "horizontal" | "vertical"; // 슬라이드 방향
  slidesPerView?: number; // 한 번에 보여줄 슬라이드 수
  spaceBetween?: number; // 슬라이드 간의 간격
  autoplay?: boolean; // 자동 재생 여부
  customClass?: string; // 사용자 정의 클래스
  renderSlide: ComponentType<{ data: T }>; // 슬라이드 UI를 렌더링하는 함수
}

/** 실제 슬라이더 (swiper). 무거워서 CustomSlider 가 필요할 때만 불러온다. */
export default function SwiperSlider<T>({
  data,
  direction,
  slidesPerView,
  spaceBetween,
  autoplay = false,
  customClass = "",
  breakpoints,
  renderSlide: RenderSlideComponent, // 슬라이드 UI를 외부에서 정의
}: CustomSliderProps<T>) {
  return (
    <Swiper
      modules={[Scrollbar, A11y, Autoplay]}
      spaceBetween={spaceBetween}
      direction={direction}
      slidesPerView={slidesPerView}
      breakpoints={breakpoints}
      className={`w-full ${customClass}`}
      autoplay={autoplay}
      scrollbar={{ draggable: true }}
    >
      {data.map((item, index) => (
        <SwiperSlide key={index}>
          <RenderSlideComponent data={item} />
        </SwiperSlide>
      ))}
    </Swiper>
  );
}

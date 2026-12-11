import { SwiperSlide } from "swiper/react";

// Import Swiper styles
import "swiper/css";
import { RankIcon } from "@/config/icons";

const medalTone = (rank: number) =>
  rank === 1
    ? "bg-[#FFF4DC] text-[#E8A317] dark:bg-[#E8A317]/20 dark:text-[#FFC94D]"
    : rank === 2
      ? "bg-[#EEF1F5] text-[#6B7684] dark:bg-white/10 dark:text-[#C3CAD3]"
      : rank === 3
        ? "bg-[#FFF0E6] text-[#D9772B] dark:bg-[#D9772B]/20 dark:text-[#FFAA66]"
        : "bg-content2 text-default-500";

export default function RankSlider({ data }: any) {
  return (
    <SwiperSlide
      key={data.rank + data.name}
      className="flex items-center justify-center"
    >
      <div className="flex h-full w-full items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex size-9 shrink-0 items-center justify-center rounded-full ${medalTone(data.rank)}`}
          >
            <RankIcon />
          </span>
          <p className="flex min-w-0 items-baseline gap-2 text-[15px] font-semibold text-foreground">
            <span className="truncate">
              {`${data.name}${data.sex === "male" ? " 형제" : data.sex === "female" ? " 자매" : ""}`}
            </span>
            <span className="shrink-0 text-[13px] font-medium text-[#2B6CD4] dark:text-[#7DB0FF]">
              만나 {data.count}회
            </span>
          </p>
        </div>
        <p className="shrink-0 text-[15px] font-bold text-foreground">
          {data.rank}
          <span className="text-[13px] font-medium text-default-500">위</span>
        </p>
      </div>
    </SwiperSlide>
  );
}

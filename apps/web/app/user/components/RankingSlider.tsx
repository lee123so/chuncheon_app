import { Autoplay, Scrollbar, A11y } from "swiper/modules";

import { Swiper, SwiperSlide } from "swiper/react";

// Import Swiper styles
import "swiper/css";
import { RankIcon } from "@/config/icons";

export default function RankSlider({data}:any) {
 
  return (

        <SwiperSlide key={data.rank+data.name} className=" flex justify-center items-center">
          <div
            
            className="flex w-full h-full items-center justify-between"
          >
            <div className=" flex items-center gap-3">
              <div className="h-full">
                <RankIcon />
              </div>
              <p className="font-semibold flex items-center gap-2">
                {`${data.name} ${data.sex === "male" ? "형제" : "자매"}`}
                <span className="text-small font-light text-color_ready">
                  {" "}
                  묵상횟수:{data.count}번
                </span>
              </p>
            </div>
            <p>{data.rank}위</p>
          </div>
        </SwiperSlide>


  );
}

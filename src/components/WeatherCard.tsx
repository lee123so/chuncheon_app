"use client";

import { CloudIcon } from "@/config/icons";
import { Card, CardBody, CardHeader, Image } from "@heroui/react";
// import { HomeIcon, CalendarIcon, CheckIcon, BookOpenIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function WeatherCard() {
  const pathname = usePathname();

  return (
    <Card
      classNames={{ body: "light:bg-color_primary" }}
      className="py-4 px-4  bg-color_primary dark:bg-[#18181b]"
    >
      <CardHeader className="pb-4 py-2 flex-row justify-between gap-1 items-center">
        <div>
          <CloudIcon />
        </div>
        <div className=" flex flex-col justify-end gap-3 items-end text-large">
          <div className="flex-col items-end flex">
            <div className="flex pb-2 gap-1">
              <span className="text-white text-sm font-light">
                {new Date().toLocaleString("ko-KR", { year: "numeric" })}
              </span>
              <span className="text-white text-sm font-light">
                {new Date().toLocaleString("ko-KR", {
                  month: "long",
                  day: "numeric",
                })}
              </span>
              <span className="text-white text-sm font-light">
                {new Date().toLocaleString("ko-KR", { weekday: "long" })}
              </span>
            </div>
            <p className="text-color_text_highlight text-sm font-light">비올 확률:20%</p>
            <p className="text-color_text_highlight text-sm font-light">바람: 많음</p>
          </div>
          <div className=" text-white flex gap-2 items-end ">
            <p className="text-sm text-color_text_highlight font-light">
              강원도 춘천
            </p>
            <strong className="text-4xl font-bold ">
              31.5{" "}
              <span className=" font-light text-medium text-color_text_highlight">
                ℃
              </span>
            </strong>
          </div>
        </div>
      </CardHeader>
      <CardBody className=" bg-black/30 rounded-lg flex-col gap-2 w-full i ">
        <small className="text-color_text_sub_ight ">청년회 푯대 말씀</small>
        <p className="text-small text-color_light font-medium">
          여호와께서 너를 축복하시고 지키시기 원하노라. 민수기 6:24{" "}
        </p>
      </CardBody>
    </Card>
  );
}

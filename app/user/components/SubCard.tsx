"use client";

import { CheckSubIcon1, CloudIcon, RightArrowIcon } from "@/config/icons";
import { Card, CardBody, CardHeader, Image } from "@heroui/react";


export default function SubCard({title,contnet,icon}:{title:string,contnet:any,icon: any}) {

  return (
        <Card className="w-full">
               <CardBody className="flex flex-row items-center justify-between ">
                 <div className="flex p-1 flex-col gap-1">
                   <p className="font-semibold text-color_text_sub dark:text-color_light text-lg">
                     {title}
                   </p>
                   <span className="text-color_text_highlight whitespace-pre-line text-xs font-light">
                     {contnet}
                   </span>
                   <div className="pt-2 text-gray-300">
                     {" "}
                     <RightArrowIcon />
                   </div>
                 </div>
                 <div className="py-1 flex flex-col h-full justify-end">
                   {icon}
                 </div>
               </CardBody>
             </Card>
  );
}

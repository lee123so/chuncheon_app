import Link from "next/link";
import { Card, CardBody, CardFooter, Image } from "@heroui/react";

export type ImageCardData = {
  title: string;
  img: string;
  createAt: string;
  /** 누르면 이동할 주소 */
  href?: string;
};

export default function ImageCard({ data }: { data: ImageCardData }) {
  return (
    <Card
      isPressable={Boolean(data.href)}
      {...(data.href ? { as: Link, href: data.href } : {})}
      className="w-full"
      shadow="sm"
    >
      <CardBody className="overflow-visible p-0">
        <Image
          alt={data.title}
          className="w-full object-cover h-[140px]"
          radius="lg"
          shadow="sm"
          src={data.img}
          width="100%"
        />
      </CardBody>
      <CardFooter className="text-small py-4 flex justify-between">
        <b className="flex-1 line-clamp-1">{data.title}</b>
        <p className=" text-default-500">{data.createAt}</p>
      </CardFooter>
    </Card>
  );
}

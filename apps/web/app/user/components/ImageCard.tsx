import { Card, CardBody, CardFooter,Image } from "@heroui/react";

export default function ImageCard({data}:any) {

  return (
        <Card  isPressable shadow="none" className="w-full" onPress={() => console.log("item pressed")}>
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

import Link from "next/link";

import PhotoThumb from "@/components/board/PhotoThumb";

export type ImageCardData = {
  title: string;
  img: string;
  createAt: string;
  /** 누르면 이동할 주소 */
  href?: string;
};

export default function ImageCard({ data }: { data: ImageCardData }) {
  const content = (
    <>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-content2">
        <PhotoThumb
          alt={data.title}
          sizes="(min-width: 768px) 33vw, 50vw"
          src={data.img}
        />
      </div>
      <div className="px-3 py-2.5">
        <p className="line-clamp-1 text-[14px] font-semibold text-foreground">
          {data.title}
        </p>
        <p className="text-[12px] text-default-500">{data.createAt}</p>
      </div>
    </>
  );

  return data.href ? (
    <Link
      className="app-card app-pressable block overflow-hidden active:!scale-[0.97]"
      href={data.href}
    >
      {content}
    </Link>
  ) : (
    <div className="app-card overflow-hidden">{content}</div>
  );
}

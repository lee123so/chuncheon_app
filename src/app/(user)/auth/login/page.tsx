import LoginForm from "@/components/login/LoginForm";
import { Logo } from "@/config/icons";
import Image from "next/image";

export default function LoginPage() {
  return (
    <>
      <div className="flex flex-col justify-start h-full items-center w-full ">
        <div className="w-full py-10 relative max-h-80 h-full justify-center flex-col flex items-center">
          <Image
            className=" absolute opacity-30 -right-0 top-8 py-3 "
            src={"/logo1.svg"}
            alt={""}
            width={200}
            height={200}
          />
          <h1 className="text-xl font-medium text-start w-full text-zinc-600">
            춘천교회 <br />
            청년회 교제 마당
          </h1>
          <p className="text-sm text-zinc-400 py-3 text-start w-full">
            청년회에서의 즐거운 교제
          </p>
        </div>
        <div className="w-full flex-1">
          <LoginForm />
        </div>
      </div>
    </>
  );
}

"use client";
import LoginForm from "@/components/login/LoginForm";
import RegisterForm from "@/components/login/RegisterForm";
import { Logo } from "@/config/icons";
import Image from "next/image";

export default function LoginPage() {
  return (
    <>
      <div className="flex flex-col justify-center min-h-dvh items-center w-full ">
        <RegisterForm />
      </div>
    </>
  );
}

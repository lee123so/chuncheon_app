"use client";
import React, { useState } from "react";
import { Form, Input, Button } from "@heroui/react";
import { Divider } from "@heroui/divider";
import Image from "next/image";
export default function LoginForm() {
  const [action, setAction] = useState<string>("");

  return (
    <div className="flex justify-center  w-full">
      <Form
        className="w-full items-center
         flex flex-col gap-4"
        onReset={() => setAction("reset")}
        onSubmit={(e) => {
          e.preventDefault();
          let data = Object.fromEntries(new FormData(e.currentTarget));

          setAction(`submit ${JSON.stringify(data)}`);
        }}
      >
        <Input
          isRequired
          errorMessage="Please enter a valid username"
          label="아이디"
          labelPlacement="outside"
          name="username"
          placeholder="아이디를 입력해주세요."
          type="text"
        />

        <Input
          isRequired
          errorMessage="Please enter a valid email"
          label="비밀번호"
          labelPlacement="outside"
          name="password"
          placeholder="비밀번호를 입력해주세요."
          type="password"
        />

        <div className=" w-full flex pt-10 flex-col gap-2">
          <Button color="primary" fullWidth type="submit">
            이메일로 로그인
          </Button>
          <Button
            type="reset"
            className="bg-[#FEE500] font-semibold"
            fullWidth
            variant="flat"
            startContent={
              <Image
                src="/kakao.svg"
                alt="카카오 로그인"
                width={15}
                height={15}
              />
            }
          >
            카카오 로그인
          </Button>
        </div>
        <small>아직 회원이 아니신가요?</small>
        <Divider />
        <div className="flex w-full justify-center gap-2">
          <Button type="reset" fullWidth variant="flat">
            회원가입
          </Button>
        </div>
      </Form>
    </div>
  );
}

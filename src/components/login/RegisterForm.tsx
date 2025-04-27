import React, { useState } from "react";
import { Form, Input, Button } from "@heroui/react";
import InputWithButton from "../common/InputWithButton";
import { MailIcon } from "@/config/icons";
import { PhoneIcon } from "@heroicons/react/24/solid";

export default function RegisterForm() {
  const [action, setAction] = useState<string>("");

  return (
    <Form
      className="w-full flex-1 flex flex-col text-gray-500 gap-8"
      onReset={() => setAction("reset")}
      onSubmit={(e) => {
        e.preventDefault();
        let data = Object.fromEntries(new FormData(e.currentTarget));

        setAction(`submit ${JSON.stringify(data)}`);
      }}
    >
      <InputWithButton
        placeholder="you@gmail.com"
        label="이메일"
        discription="이메일 형식에 맞게 작성해주세요."
        buttonTitle="중복확인"
        startContent={<MailIcon className="text-gray-400" />}
        onSubmit={() => {
          console.log("중복확인");
        }}
        inputChange={() => console.log("d")}
      />
      <div className="w-full flex flex-col gap-2">
        <Input
          errorMessage="Please enter a valid email"
          label="비밀번호"
          labelPlacement="outside"
          name="password"
          radius="sm"
          placeholder="비밀번호"
          type="password"
        />
        <Input
          isRequired
          errorMessage="Please enter a valid email"
          labelPlacement="outside"
          name="password_check"
          radius="sm"
          description="6 ~ 20자/영문 대문자,소문자,숫자,특수문자 중 2가지 이상 조합 "
          placeholder="비밀번호 확인"
          type="password"
        />
      </div>
      <Input
        errorMessage="Please enter a valid email"
        label="이름"
        labelPlacement="outside"
        name="name"
        radius="sm"
        placeholder="베드로"
        description="이름은 정확하게 기재 부탁드립니다."
        type="password"
      />
      <InputWithButton
        placeholder="010-0000-0000"
        label="휴대폰 번호"
        discription="이메일 형식에 맞게 작성해주세요."
        buttonTitle="인증번호"
        startContent={<PhoneIcon className="w-3 text-gray-400" />}
        onSubmit={() => {
          console.log("중복확인");
        }}
        inputChange={() => console.log("d")}
      />
      <div className="flex mt-auto w-full gap-2">
        <Button color="primary" fullWidth type="submit">
          가입하기
        </Button>
      </div>
    </Form>
  );
}

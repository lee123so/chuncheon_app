"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  CardBody,
  Checkbox,
  Form,
  Input,
  Radio,
  RadioGroup,
  Select,
  SelectItem,
} from "@heroui/react";

import {
  CAR_SEAT_OPTION_LIST,
  EditableProfile,
  Gender,
  MaritalStatus,
  MemberProfile,
  isMemberConnected,
  signUpApi,
  updateMyProfileApi,
} from "@/apis/memberApi";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/apis/passwordApi";

const MAX_CAR_SEATS = 12;

/** 숫자만 남기고 010-0000-0000 모양으로 맞춘다. */
const getFormattedPhone = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 11);

  if (digits.length < 4) return digits;
  if (digits.length < 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`;

  return `${digits.slice(0, 3)}-${digits.slice(3, -4)}-${digits.slice(-4)}`;
};

const getSeatLabel = (seats: number) =>
  seats >= MAX_CAR_SEATS ? `${seats}인승 이상` : `${seats}인승`;

function FormSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="w-full" radius="lg" shadow="sm">
      <CardBody className="flex flex-col gap-5 p-5">
        <h2 className="text-sm font-semibold text-sky-700 dark:text-sky-300">
          {title}
        </h2>
        {children}
      </CardBody>
    </Card>
  );
}

type RegisterFormProps = {
  /**
   * signup: 이메일 회원가입 (계정 + 인적사항)
   * complete: 카카오로 이미 로그인한 회원이 인적사항만 채우기
   * edit: 내 정보에서 인적사항 고치기 (initialProfile 이 필요하다)
   */
  mode?: "signup" | "complete" | "edit";
  initialProfile?: EditableProfile;
};

const SUBMIT_LABEL = {
  signup: "가입하기",
  complete: "저장하고 시작하기",
  edit: "저장하기",
};

/** 처음 값에서 달라진 칸만 고른다. 그사이 관리자가 고친 다른 칸을 덮어쓰지 않게 한다. */
const getChangedProfile = (
  profile: MemberProfile,
  initialProfile?: EditableProfile,
): Partial<MemberProfile> =>
  Object.fromEntries(
    Object.entries(profile).filter(
      ([key, value]) => value !== initialProfile?.[key as keyof MemberProfile],
    ),
  );

export default function RegisterForm({
  mode = "signup",
  initialProfile,
}: RegisterFormProps) {
  const router = useRouter();
  const isSignUp = mode === "signup";
  const isEdit = mode === "edit";
  const [password, setPassword] = useState("");
  const [passwordCheck, setPasswordCheck] = useState("");
  const [phone, setPhone] = useState(
    getFormattedPhone(initialProfile?.phone ?? ""),
  );
  const [gender, setGender] = useState<Gender | "">(
    initialProfile?.gender ?? "",
  );
  const [hasCar, setHasCar] = useState<"yes" | "no" | "">(
    initialProfile ? (initialProfile.hasCar ? "yes" : "no") : "",
  );
  const [carSeats, setCarSeats] = useState(
    String(initialProfile?.carSeats ?? ""),
  );
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus | "">(
    initialProfile?.maritalStatus ?? "",
  );
  const [isAgreed, setIsAgreed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [doneMessage, setDoneMessage] = useState("");

  const isPasswordMismatch =
    passwordCheck.length > 0 && password !== passwordCheck;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    if (isPasswordMismatch) {
      setErrorMessage("비밀번호 확인이 일치하지 않아요.");

      return;
    }
    if (!gender || !hasCar || !maritalStatus) {
      setErrorMessage("성별, 차량 유무, 결혼 여부를 골라주세요.");

      return;
    }
    if (hasCar === "yes" && !carSeats) {
      setErrorMessage("차량이 몇 인승인지 골라주세요.");

      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    try {
      const profile: MemberProfile = {
        name: String(formData.get("name")).trim(),
        phone,
        birthDate: String(formData.get("birthDate")),
        gender,
        hasCar: hasCar === "yes",
        carSeats: hasCar === "yes" ? Number(carSeats) : null,
        maritalStatus,
        salvationDate: String(formData.get("salvationDate") ?? ""),
      };

      if (!isSignUp) {
        const patch = getChangedProfile(profile, initialProfile);

        if (Object.keys(patch).length > 0) await updateMyProfileApi(patch);
        router.replace(isEdit ? "/profile" : "/home");

        return;
      }

      const result = await signUpApi({
        email: String(formData.get("email")),
        password,
        ...profile,
      });

      setDoneMessage(
        result.isEmailConfirmationRequired
          ? "가입 확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해주세요."
          : "가입이 끝났어요. 이제 로그인할 수 있어요.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isSignUp
            ? "가입하지 못했어요."
            : "저장하지 못했어요.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 관리자가 목록에 없는 인승으로 저장해 두었으면 그 값도 고를 수 있게 한다.
  const savedSeats = initialProfile?.carSeats;
  const seatOptionList: number[] =
    !savedSeats || CAR_SEAT_OPTION_LIST.some((seats) => seats === savedSeats)
      ? [...CAR_SEAT_OPTION_LIST]
      : [...CAR_SEAT_OPTION_LIST, savedSeats].sort((a, b) => a - b);

  if (doneMessage) {
    return (
      <Card className="w-full" radius="lg" shadow="sm">
        <CardBody className="flex flex-col items-center gap-4 p-8 text-center">
          <span className="text-4xl">🎉</span>
          <p className="text-lg font-bold text-zinc-800 dark:text-zinc-50">
            환영해요!
          </p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {doneMessage}
          </p>
          <Button
            fullWidth
            as={Link}
            color="primary"
            href="/auth/login"
            radius="sm"
            size="lg"
          >
            로그인하러 가기
          </Button>
        </CardBody>
      </Card>
    );
  }

  return (
    <Form
      className="flex w-full flex-col gap-4"
      validationBehavior="native"
      onSubmit={handleSubmit}
    >
      {isSignUp && (
        <FormSection title="계정">
          <Input
            isRequired
            autoComplete="email"
            errorMessage="이메일 형식에 맞게 입력해주세요."
            label="이메일"
            labelPlacement="outside"
            name="email"
            placeholder="you@example.com"
            radius="sm"
            type="email"
          />
          <Input
            isRequired
            autoComplete="new-password"
            description={`${PASSWORD_MIN_LENGTH}~${PASSWORD_MAX_LENGTH}자로 입력해주세요.`}
            errorMessage={`${PASSWORD_MIN_LENGTH}~${PASSWORD_MAX_LENGTH}자로 입력해주세요.`}
            label="비밀번호"
            labelPlacement="outside"
            maxLength={PASSWORD_MAX_LENGTH}
            minLength={PASSWORD_MIN_LENGTH}
            name="password"
            placeholder="비밀번호"
            radius="sm"
            type="password"
            value={password}
            onValueChange={setPassword}
          />
          <Input
            isRequired
            autoComplete="new-password"
            errorMessage="비밀번호가 일치하지 않아요."
            isInvalid={isPasswordMismatch}
            label="비밀번호 확인"
            labelPlacement="outside"
            name="passwordCheck"
            placeholder="비밀번호를 한 번 더 입력해주세요"
            radius="sm"
            type="password"
            value={passwordCheck}
            onValueChange={setPasswordCheck}
          />
        </FormSection>
      )}

      <FormSection title="기본 정보">
        <Input
          isRequired
          autoComplete="name"
          defaultValue={initialProfile?.name}
          description="교회에서 부르는 이름 그대로 적어주세요."
          label="이름"
          labelPlacement="outside"
          maxLength={20}
          name="name"
          placeholder="홍길동"
          radius="sm"
        />
        <Input
          isRequired
          autoComplete="tel"
          errorMessage="010-0000-0000 형식으로 입력해주세요."
          inputMode="numeric"
          label="휴대폰 번호"
          labelPlacement="outside"
          name="phone"
          pattern="01[0-9]-[0-9]{3,4}-[0-9]{4}"
          placeholder="010-0000-0000"
          radius="sm"
          value={phone}
          onValueChange={(value) => setPhone(getFormattedPhone(value))}
        />
        <Input
          isRequired
          defaultValue={initialProfile?.birthDate}
          label="생년월일"
          labelPlacement="outside"
          max={new Date().toISOString().slice(0, 10)}
          name="birthDate"
          placeholder="생년월일"
          radius="sm"
          type="date"
        />
        <Input
          defaultValue={initialProfile?.salvationDate}
          description="모르면 비워 두셔도 돼요. 홈 화면 구원생월자에 이름이 나와요."
          label="구원생일"
          labelPlacement="outside"
          max={new Date().toISOString().slice(0, 10)}
          name="salvationDate"
          placeholder="구원생일"
          radius="sm"
          type="date"
        />
        <RadioGroup
          isRequired
          label="성별"
          orientation="horizontal"
          size="sm"
          value={gender}
          onValueChange={(value) => setGender(value as Gender)}
        >
          <Radio value="male">남</Radio>
          <Radio className="ml-4" value="female">
            여
          </Radio>
        </RadioGroup>
      </FormSection>

      <FormSection title="차량">
        <RadioGroup
          isRequired
          description="행사 때 이동 차량을 짤 때 참고해요."
          label="차량이 있나요?"
          orientation="horizontal"
          size="sm"
          value={hasCar}
          onValueChange={(value) => {
            setHasCar(value as "yes" | "no");
            if (value === "no") setCarSeats("");
          }}
        >
          <Radio value="yes">있어요</Radio>
          <Radio className="ml-4" value="no">
            없어요
          </Radio>
        </RadioGroup>
        {hasCar === "yes" && (
          <Select
            isRequired
            label="몇 인승인가요?"
            labelPlacement="outside"
            placeholder="인승을 골라주세요"
            // 화면 아래쪽에서 열 때 화면이 살짝 밀리면서 바로 닫히지 않게 한다.
            popoverProps={{ shouldCloseOnScroll: false }}
            radius="sm"
            selectedKeys={carSeats ? [carSeats] : []}
            onSelectionChange={(keys) =>
              setCarSeats(String(Array.from(keys)[0] ?? ""))
            }
          >
            {seatOptionList.map((seats) => (
              <SelectItem key={String(seats)}>{getSeatLabel(seats)}</SelectItem>
            ))}
          </Select>
        )}
      </FormSection>

      <FormSection title="결혼 여부">
        <RadioGroup
          isRequired
          aria-label="결혼 여부"
          orientation="horizontal"
          size="sm"
          value={maritalStatus}
          onValueChange={(value) => setMaritalStatus(value as MaritalStatus)}
        >
          <Radio value="single">미혼</Radio>
          <Radio className="ml-4" value="married">
            기혼
          </Radio>
        </RadioGroup>
      </FormSection>

      <div className="w-full rounded-large bg-white/70 p-4 text-xs leading-relaxed text-zinc-500 dark:bg-zinc-900/60 dark:text-zinc-400">
        <p>입력한 정보는 청년회 연락과 행사 준비에만 쓰여요.</p>
        <ul className="mt-1 list-disc pl-4">
          <li>
            이름, 구원생일, 차량 정보는 구원생월자와 차량 편성에 쓰여서 다른
            회원도 볼 수 있어요.
          </li>
          <li>
            휴대폰 번호, 생년월일, 성별, 결혼 여부는 본인과 관리자만 볼 수
            있어요.
          </li>
        </ul>
        {!isEdit && (
          <Checkbox
            isRequired
            className="mt-2 block"
            isSelected={isAgreed}
            size="sm"
            onValueChange={setIsAgreed}
          >
            <span className="text-sm text-zinc-700 dark:text-zinc-200">
              개인정보 수집·이용에 동의해요
            </span>
          </Checkbox>
        )}
      </div>

      {errorMessage && (
        <p className="w-full rounded-medium bg-danger-50 px-3 py-2 text-sm text-danger">
          {errorMessage}
        </p>
      )}

      <Button
        fullWidth
        color="primary"
        isDisabled={!isEdit && !isAgreed}
        isLoading={isLoading}
        radius="sm"
        size="lg"
        type="submit"
      >
        {SUBMIT_LABEL[mode]}
      </Button>

      {!isMemberConnected && (
        <p className="w-full text-center text-xs text-zinc-400">
          체험 모드: 가입 정보가 이 기기에만 저장돼요.
        </p>
      )}
    </Form>
  );
}

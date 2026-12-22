"use client";

import { useEffect, useState } from "react";
import { Spinner } from "@heroui/react";

import { EditableProfile, fetchMyEditableProfileApi } from "@/apis/memberApi";
import BoardHeader from "@/components/board/BoardHeader";
import RegisterForm from "@/components/login/RegisterForm";

/** 로그인한 회원이 자기 인적사항을 고치는 화면 */
export default function ProfileEditPage() {
  const [profile, setProfile] = useState<EditableProfile | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    fetchMyEditableProfileApi()
      .then(setProfile)
      .catch((error) =>
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "내 정보를 불러오지 못했어요.",
        ),
      );
  }, []);

  return (
    <div className="mx-auto max-w-2xl pb-4">
      <BoardHeader backHref="/profile" title="내 정보 수정" />
      <p className="app-subtitle mb-4">
        부서와 등급은 관리자에게 말씀해 주세요.
      </p>
      {profile && <RegisterForm initialProfile={profile} mode="edit" />}
      {!profile && !errorMessage && (
        <div className="flex justify-center py-20">
          <Spinner label="내 정보를 불러오고 있어요" />
        </div>
      )}
      {errorMessage && (
        <p className="py-10 text-center text-sm text-danger">{errorMessage}</p>
      )}
    </div>
  );
}

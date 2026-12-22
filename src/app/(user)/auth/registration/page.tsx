import AuthPageLayout from "@/components/login/AuthPageLayout";
import RegisterForm from "@/components/login/RegisterForm";

export default function RegistrationPage() {
  return (
    <AuthPageLayout
      description="청년회 활동에 필요한 정보만 받아요."
      title="회원가입"
    >
      <RegisterForm />
    </AuthPageLayout>
  );
}

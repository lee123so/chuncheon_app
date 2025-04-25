import LoginForm from "@/components/login/LoginForm";
import { Logo } from "@/config/icons";

export default function LoginPage() {
  return (
    <>
      <div className="flex flex-col ">
        <div>
          <Logo width={250} height={250} />
        </div>
        <LoginForm />
      </div>
    </>
  );
}

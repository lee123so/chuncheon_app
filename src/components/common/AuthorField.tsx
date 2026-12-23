import { Input } from "@heroui/react";

import { isSupabaseConnected } from "@/apis/supabaseAuth";

type AuthorFieldProps = {
  label?: string;
  value: string;
  onValueChange: (value: string) => void;
};

/** 글쓴이 이름. 로그인한 회원은 자기 이름으로만 올릴 수 있어서 보여 주기만 한다. */
const AuthorField = ({
  label = "이름",
  value,
  onValueChange,
}: AuthorFieldProps) =>
  isSupabaseConnected ? (
    <p className="px-1 text-sm text-default-600">
      <b className="font-semibold text-foreground">{value}</b> 이름으로
      올라가요.
    </p>
  ) : (
    <Input
      isRequired
      label={label}
      maxLength={20}
      placeholder="예: 홍길동"
      value={value}
      onValueChange={onValueChange}
    />
  );

export default AuthorField;

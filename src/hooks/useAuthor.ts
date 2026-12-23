import { useEffect, useState } from "react";

import { getSession, isSupabaseConnected } from "@/apis/supabaseAuth";

const AUTHOR_STORAGE_KEY = "chuncheon-board-author";

/**
 * 글쓴이 이름.
 * 서버에 연결되어 있으면 로그인한 회원 이름으로 고정한다. (저장되는 이름도 데이터베이스가 채운다)
 * 체험 모드에서는 직접 적고, 한 번 적은 이름을 다시 채워 준다.
 */
export const useAuthor = () => {
  const [author, setAuthor] = useState("");

  useEffect(() => {
    const name = getSession()?.name ?? "";

    setAuthor(
      isSupabaseConnected
        ? name || "회원"
        : (localStorage.getItem(AUTHOR_STORAGE_KEY) ?? name),
    );
  }, []);

  const saveAuthor = () => {
    if (!isSupabaseConnected) {
      localStorage.setItem(AUTHOR_STORAGE_KEY, author.trim());
    }
  };

  return { author, setAuthor, saveAuthor };
};

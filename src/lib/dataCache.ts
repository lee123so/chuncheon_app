/**
 * 화면 데이터 캐시 (탭을 옮길 때 바로 보이게)
 *
 * 앱의 모든 API 는 fetch 로 Supabase(/rest/v1) 를 읽는다. 여기서 fetch 를 한 번 감싸서
 * "이전에 받은 내용을 먼저 바로 돌려주고, 뒤에서 새로 받아 오는"(stale-while-revalidate)
 * 방식으로 바꾼다. 그래서 화면(페이지) 코드는 하나도 고치지 않아도 된다.
 *
 * - 읽기(GET, 읽기 전용 rpc)만 캐시한다. 응답이 성공(2xx)일 때만 저장한다.
 * - 방금(15초 안) 받은 내용은 그대로 쓰고, 그보다 오래되면 먼저 보여 준 뒤 뒤에서 다시 받는다.
 *   새로 받은 내용이 달라지면 "data-cache:updated" 이벤트를 보낸다. (LoginGuard 가 화면을 새로 그림)
 * - 글쓰기·수정·삭제(POST/PATCH/DELETE)가 한 번이라도 있으면 캐시를 모두 비운다.
 *   그래서 내가 쓴 글이 목록에 안 보이는 일은 없다.
 * - 로그인한 사람이 바뀌면(로그아웃 포함) 캐시를 모두 비운다.
 * - 앱을 껐다 켜도 바로 보이도록 localStorage 에 저장한다. (용량이 넘치면 조용히 건너뜀)
 */

import { SUPABASE_URL, getSession, onSessionChange } from "@/apis/supabaseAuth";

/** 이 시간 안에 받은 내용은 다시 받지 않는다. */
const FRESH_MS = 15_000;
/** 이보다 오래된 내용은 버린다. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 120;
const MAX_STORED_CHARS = 2_500_000;
const STORAGE_KEY = "chuncheon-data-cache-v1";

export const DATA_CACHE_EVENT = "data-cache:updated";

/** POST 로 부르지만 읽기만 하는 rpc (캐시해도 되는 것) */
const READ_ONLY_RPC = [
  "carpool_member_list",
  "my_member_role",
  "salvation_birthdays_of_month",
  "manna_ranking",
  "my_manna_stats",
  "is_admin",
];

type Entry = {
  t: number;
  status: number;
  headers: [string, string][];
  body: string;
};

type Store = { userId: string; entries: Record<string, Entry> };

let store: Store = { userId: "", entries: {} };
/** 쓰기가 일어날 때마다 올라간다. 그 전에 출발한 응답은 저장하지 않는다. */
let generation = 0;
const inflight = new Map<string, Promise<Entry | null>>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;

const currentUserId = () => getSession()?.userId ?? "";

const load = () => {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "null",
    ) as Store | null;

    if (saved && saved.userId === currentUserId() && saved.entries) {
      store = saved;
    }
  } catch {
    // 깨진 값이면 새로 시작
  }
  store.userId = currentUserId();
};

const scheduleSave = () => {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const now = Date.now();
      const list = Object.entries(store.entries)
        .filter(([, e]) => now - e.t < MAX_AGE_MS)
        .sort((a, b) => b[1].t - a[1].t)
        .slice(0, MAX_ENTRIES);

      store.entries = Object.fromEntries(list);
      const text = JSON.stringify(store);

      if (text.length > MAX_STORED_CHARS) {
        localStorage.removeItem(STORAGE_KEY);

        return;
      }
      localStorage.setItem(STORAGE_KEY, text);
    } catch {
      // 저장 공간이 꽉 찼으면 메모리에만 둔다.
    }
  }, 500);
};

export const clearDataCache = () => {
  generation += 1;
  store = { userId: currentUserId(), entries: {} };
  inflight.clear();
  // 바로 앱을 닫거나 새로 열어도 예전 내용이 되살아나지 않게, 저장된 것은 곧바로 지운다.
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 저장 공간을 쓸 수 없으면 메모리에만 있으므로 지울 것이 없다.
  }
  scheduleSave();
};

const toResponse = (entry: Entry) =>
  new Response(entry.body, {
    status: entry.status,
    headers: entry.headers,
  });

const headerValue = (headers: HeadersInit | undefined, name: string) => {
  if (!headers) return "";
  try {
    return new Headers(headers).get(name) ?? "";
  } catch {
    return "";
  }
};

/** 캐시할 읽기 요청이면 키를, 아니면 null. 쓰기 요청이면 "write". */
const classify = (
  url: string,
  init: RequestInit | undefined,
): string | null | "write" => {
  const method = (init?.method ?? "GET").toUpperCase();
  const isSupabaseRest =
    Boolean(SUPABASE_URL) && url.startsWith(`${SUPABASE_URL}/rest/v1/`);
  const isOwnApi = url.startsWith("/api/weather");

  if (!isSupabaseRest && !isOwnApi) return null;

  // 로그인한 토큰으로 읽었는지, 익명 키로 읽었는지에 따라 결과가 다를 수 있다.
  const auth = headerValue(init?.headers, "Authorization");
  const apikey = headerValue(init?.headers, "apikey");
  const who = auth && auth !== `Bearer ${apikey}` ? "user" : "anon";
  const prefer = headerValue(init?.headers, "Prefer");
  const range = headerValue(init?.headers, "Range");

  if (method === "GET") return `${who}|GET|${url}|${prefer}|${range}`;
  if (method === "HEAD") return null;

  if (method === "POST" && isSupabaseRest) {
    const rpc = url.slice(`${SUPABASE_URL}/rest/v1/rpc/`.length).split("?")[0];

    if (
      url.startsWith(`${SUPABASE_URL}/rest/v1/rpc/`) &&
      READ_ONLY_RPC.includes(rpc) &&
      (init?.body === undefined || typeof init.body === "string")
    ) {
      return `${who}|RPC|${url}|${init?.body ?? ""}`;
    }
  }

  return isSupabaseRest ? "write" : null;
};

export const installDataCache = () => {
  if (typeof window === "undefined") return;
  const w = window as typeof window & { __dataCacheInstalled?: boolean };

  if (w.__dataCacheInstalled) return;
  w.__dataCacheInstalled = true;

  load();

  // 로그인한 사람이 바뀌면 비운다. (토큰만 새로 받은 경우는 그대로 둔다)
  onSessionChange(() => {
    if (currentUserId() !== store.userId) clearDataCache();
  });

  const originalFetch = window.fetch.bind(window);

  const fetchToEntry = (
    key: string,
    input: RequestInfo | URL,
    init: RequestInit | undefined,
  ): Promise<Entry | null> => {
    const running = inflight.get(key);

    if (running) return running;

    const startedAt = generation;
    const promise = originalFetch(input, init)
      .then(async (response) => {
        const entry: Entry = {
          t: Date.now(),
          status: response.status,
          headers: Array.from(response.headers.entries()),
          body: await response.text(),
        };

        if (response.ok && startedAt === generation) {
          store.entries[key] = entry;
          scheduleSave();
        }

        return entry;
      })
      .finally(() => {
        if (inflight.get(key) === promise) inflight.delete(key);
      });

    inflight.set(key, promise);

    return promise;
  };

  window.fetch = async (input, init) => {
    const url =
      typeof input === "string"
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    // Request 객체로 부르는 경우는 그대로 보낸다. (이 앱에선 쓰지 않음)
    const kind = input instanceof Request ? null : classify(url, init);

    if (kind === null) return originalFetch(input, init);

    if (kind === "write") {
      // 무엇이 바뀌었는지 일일이 따지지 않고 모두 비운다. 보낸 뒤에도 한 번 더 비운다.
      clearDataCache();

      return originalFetch(input, init).finally(clearDataCache);
    }

    const key = kind;
    const cached = store.entries[key];

    if (cached && currentUserId() === store.userId) {
      if (Date.now() - cached.t > FRESH_MS) {
        // 먼저 보여 주고, 뒤에서 새로 받는다.
        fetchToEntry(key, input, init)
          .then((fresh) => {
            if (
              fresh &&
              fresh.status === cached.status &&
              fresh.body !== cached.body
            ) {
              window.dispatchEvent(
                new CustomEvent(DATA_CACHE_EVENT, { detail: { url } }),
              );
            }
          })
          .catch(() => {});
      }

      return toResponse(cached);
    }

    const entry = await fetchToEntry(key, input, init);

    if (!entry) return originalFetch(input, init);

    return toResponse(entry);
  };
};

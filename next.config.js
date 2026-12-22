const defaultRuntimeCaching = require('next-pwa/cache');

const DAY = 24 * 60 * 60;

/**
 * 서비스 워커가 화면을 쓰는 동안 저장해 두는 것들.
 * 이름에 내용 해시가 붙은 파일은 바뀌지 않으므로 다시 받지 않고 바로 꺼내 쓴다.
 */
const runtimeCaching = [
  {
    // 글꼴 조각 (화면에 나온 글자에 필요한 것만 받는다)
    urlPattern: /\/_next\/static\/media\/.+\.woff2$/i,
    handler: 'CacheFirst',
    options: {
      cacheName: 'app-fonts',
      expiration: { maxEntries: 120, maxAgeSeconds: 365 * DAY },
    },
  },
  {
    urlPattern: /\/_next\/static\/.+\.(?:js|css)$/i,
    handler: 'CacheFirst',
    options: {
      cacheName: 'app-static',
      expiration: { maxEntries: 120, maxAgeSeconds: 30 * DAY },
    },
  },
  {
    // 줄인 사진. 올린 사진은 주소가 매번 새로 만들어져 내용이 바뀌지 않는다.
    urlPattern: /\/_next\/image\?url=.+$/i,
    handler: 'CacheFirst',
    options: {
      cacheName: 'app-photos',
      expiration: { maxEntries: 200, maxAgeSeconds: 30 * DAY },
    },
  },
  // 다른 서버(Supabase) 응답은 저장하지 않는다. 회원 정보가 기기에 남지 않게 하고,
  // 화면 데이터는 src/lib/dataCache.ts 가 로그인한 사람별로 따로 저장한다.
  ...defaultRuntimeCaching.filter(
    ({ options }) => options.cacheName !== 'cross-origin',
  ),
];

const withPWA = require('next-pwa')({
  dest: 'public',
  // 자동 등록은 App Router 에서 동작하지 않아 ServiceWorkerRegister 가 등록한다.
  register: false,
  // 새 버전이 배포되면 기다리지 않고 바로 바꿔 끼운다.
  skipWaiting: true,
  // 인터넷이 끊겼을 때 처음 여는 화면 대신 보여 줄 안내 화면
  fallbacks: {
    document: '/offline',
  },
  runtimeCaching,
  // 아이폰 시작 화면 이미지는 기기마다 하나만 쓰므로 미리 받아 두지 않는다.
  // 성경 본문(약 4MB)은 앱 설치 때 미리 받지 않고, 펼친 책만 받아서 캐시한다.
  // 큰 앱 아이콘은 설치하거나 알림이 올 때만 쓰인다.
  publicExcludes: [
    '!noprecache/**/*',
    '!splash/**/*',
    '!bible/**/*',
    '!icon512*',
    '!favicon.ico',
    '!apple-touch-icon.png',
  ],
  buildExcludes: [
    // 서버가 내주지 않는 파일(404). 하나라도 못 받으면 서비스 워커 설치가 통째로 실패한다.
    /app-build-manifest\.json$/,
    // 글꼴은 쓰는 조각만, 관리자 화면은 들어갈 때만 받는다.
    /static\/media\/.+\.woff2$/,
    /static\/chunks\/app\/\(user\)\/admin\//,
    // App Router 에서 쓰지 않는 파일
    /static\/chunks\/(?:pages\/|framework-|main-(?!app)|polyfills-)/,
  ],
});

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // 사진첩 사진을 화면 크기에 맞게 줄여서 보낸다. (우리 Supabase 저장소 사진만)
  images: {
    remotePatterns: supabaseUrl
      ? [
          {
            protocol: supabaseUrl.protocol.replace(':', ''),
            hostname: supabaseUrl.hostname,
            port: supabaseUrl.port,
            pathname: '/storage/v1/object/public/**',
          },
        ]
      : [],
    // 크기 종류를 적게 두어 변환 횟수를 아낀다.
    imageSizes: [256, 384],
    deviceSizes: [640, 1080],
    minimumCacheTTL: 31 * DAY,
  },

  async rewrites() {
    return [
      {
        source: '/cha/:path*', // 클라이언트에서 호출할 경로
        destination: 'http://www.khs.go.kr/cha/:path*', // 실제 API 서버
      },
    ];
  },
};

module.exports = withPWA(nextConfig);

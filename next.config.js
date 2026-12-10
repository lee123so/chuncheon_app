/** @type {import('next').NextConfig} */
const withPWA = require('next-pwa')({
  dest: 'public',
  // 새 버전이 배포되면 기다리지 않고 바로 바꿔 끼운다.
  register: true,
  skipWaiting: true,
  // 인터넷이 끊겼을 때 처음 여는 화면 대신 보여 줄 안내 화면
  fallbacks: {
    document: '/offline',
  },
  // 아이폰 시작 화면 이미지는 기기마다 하나만 쓰므로 미리 받아 두지 않는다.
  // 성경 본문(약 4MB)은 앱 설치 때 미리 받지 않고, 펼친 책만 받아서 캐시한다.
  publicExcludes: ['!noprecache/**/*', '!splash/**/*', '!bible/**/*'],
});

const nextConfig = {
    reactStrictMode: true,
  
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

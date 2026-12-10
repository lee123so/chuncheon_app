/** @type {import('next').NextConfig} */
const withPWA = require('next-pwa')({
  dest: 'public',
  // 성경 본문(약 4MB)은 앱 설치 때 미리 받지 않고, 펼친 책만 받아서 캐시한다.
  publicExcludes: ['!noprecache/**/*', '!bible/**/*'],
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
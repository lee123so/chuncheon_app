/** @type {import('next').NextConfig} */
import withPWA from "next-pwa";

const nextPWA = withPWA({
  dest: "public",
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
  
  export default nextPWA(nextConfig);

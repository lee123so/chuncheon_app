/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    esmExternals: true, // ESM 모듈을 외부 의존성으로 사용하도록 설정
  },
};

module.exports = nextConfig;

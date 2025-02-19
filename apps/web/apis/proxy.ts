import { NextApiRequest, NextApiResponse } from 'next';
import { createProxyMiddleware } from 'http-proxy-middleware';

export const config = {
  api: {
    bodyParser: false, // Body parsing 비활성화 (필요 시 설정)
  },
};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const proxy = createProxyMiddleware({
    target: 'http://www.khs.go.kr', // 실제 API 서버 주소
    changeOrigin: true,
    pathRewrite: {
      '^/api/proxy': '', // `/api/proxy` 경로 제거
    },
  });

  // Next.js API 라우트에서 proxy를 실행
  return proxy(req, res, (result) => {
    if (result instanceof Error) {
      console.error(result);
      res.status(500).json({ error: 'Proxy error' });
    }
  });
}

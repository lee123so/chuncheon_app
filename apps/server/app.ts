import express from 'express';

const app = express();

// 미들웨어 추가
app.use(express.json());

export default app;
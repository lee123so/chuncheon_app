import app from './app';
import { config } from './config/env';



// 서버 실행
app.listen(config.PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${config.PORT}`);
});

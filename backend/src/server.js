import { env } from './config/env.js';
import { createApp } from './app.js';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Wakafin Backend API berjalan di http://localhost:${env.PORT}`);
});

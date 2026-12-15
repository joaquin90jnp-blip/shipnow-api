import { validateConfig } from './config/env.config.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const config = validateConfig();

async function start() {
  await connectDB(config.MONGODB_URI);
  const app = createApp();
  app.listen(config.PORT, () => {
    console.log(`Server running on port ${config.PORT} in ${config.NODE_ENV} mode`);
  });
}

start();
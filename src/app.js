import express from 'express';
import { productRoutes } from './routes/productRoutes.js';
import { userRoutes } from './routes/userRoutes.js';
import { notFoundHandler, errorHandler } from './middlewares/errorHandler.js';

export function createApp({ productRoutes: productRouter = productRoutes, userRoutes: userRouter = userRoutes } = {}) {
  const app = express();

  app.use(express.json());

  app.use('/api/products', productRouter);
  app.use('/api/users', userRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
export default app;
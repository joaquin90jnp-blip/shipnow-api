import express from 'express';
import { productRoutes } from './routes/productRoutes.js';
import { userRoutes } from './routes/userRoutes.js';
import { HTTP_STATUS, ERROR_MESSAGES } from './constants/index.js';

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/products', productRoutes);
  app.use('/users', userRoutes);
  app.use((req, res) => res.status(HTTP_STATUS.NOT_FOUND).json({ error: ERROR_MESSAGES.ROUTE_NOT_FOUND }));
  return app;
}
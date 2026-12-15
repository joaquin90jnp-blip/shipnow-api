import express from 'express';
import { productRoutes } from './routes/productRoutes.js';
import { userRoutes } from './routes/userRoutes.js';

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/products', productRoutes);
  app.use('/users', userRoutes);
  app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
  return app;
}
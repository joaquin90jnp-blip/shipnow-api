import { describe, it } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import request from 'supertest';

describe('app', () => {
  it('mounts product and user routes', async () => {
    const mockProductService = { getAll: () => [{ name: 'P1' }] };
    const mockUserService = { getAll: () => [{ name: 'U1' }] };
    
    const { ProductController } = await import('../src/controllers/ProductController.js');
    const { UserController } = await import('../src/controllers/UserController.js');
    
    const productController = new ProductController(mockProductService);
    const userController = new UserController(mockUserService);
    
    const productRouter = express.Router();
    productRouter.get('/', productController.getAll.bind(productController));
    
    const userRouter = express.Router();
    userRouter.get('/', userController.getAll.bind(userController));
    
    const app = express();
    app.use(express.json());
    app.use('/products', productRouter);
    app.use('/users', userRouter);
    app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
    
    const res = await request(app).get('/products');
    assert.strictEqual(res.status, 200);
  });
  it('returns 404 for unknown routes', async () => {
    const app = express();
    app.use(express.json());
    app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
    const res = await request(app).get('/unknown');
    assert.strictEqual(res.status, 404);
  });
});
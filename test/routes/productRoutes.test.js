import { describe, it } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import request from 'supertest';

describe('productRoutes', () => {
  it('GET /products returns 200', async () => {
    const mockService = {
      getAll: () => [{ name: 'P1' }],
    };
    const app = express();
    app.use(express.json());
    const { ProductController } = await import('../../src/controllers/ProductController.js');
    const controller = new ProductController(mockService);
    const router = express.Router();
    router.get('/', controller.getAll.bind(controller));
    app.use('/products', router);
    
    const res = await request(app).get('/products');
    assert.strictEqual(res.status, 200);
  });
  it('POST /products returns 400 for missing body', async () => {
    const mockService = {
      create: () => { throw new Error('Price must be >= 0'); },
    };
    const app = express();
    app.use(express.json());
    const { ProductController } = await import('../../src/controllers/ProductController.js');
    const controller = new ProductController(mockService);
    const router = express.Router();
    router.post('/', controller.create.bind(controller));
    app.use('/products', router);
    
    const res = await request(app).post('/products').send({});
    assert.strictEqual(res.status, 400);
  });
});
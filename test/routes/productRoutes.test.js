import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import { Product } from '../../src/models/Product.js';
import { connectDB } from '../../src/config/db.js';
import { validateConfig } from '../../src/config/env.config.js';
import { productRoutes } from '../../src/routes/productRoutes.js';
import { HTTP_STATUS, ERROR_MESSAGES, PRODUCT_STATUS } from '../../src/constants/index.js';

describe('productRoutes (integration)', () => {
  let app;

  before(async () => {
    const config = validateConfig({
      PORT: '3000',
      MONGODB_URI: 'mongodb://localhost:27017/shipnow_test',
      NODE_ENV: 'test'
    });
    await connectDB(config.MONGODB_URI);
    await Product.deleteMany({});

    app = express();
    app.use(express.json());
    app.use('/products', productRoutes);
  });

  after(async () => {
    await mongoose.disconnect();
  });

  it('GET /products returns 200 with empty array initially', async () => {
    const res = await request(app).get('/products');
    assert.strictEqual(res.status, HTTP_STATUS.OK);
    assert.deepStrictEqual(res.body, []);
  });

  it('POST /products creates an available product', async () => {
    const res = await request(app)
      .post('/products')
      .send({ name: 'Caja', description: 'Caja chica', price: 100, stock: 5 });
    assert.strictEqual(res.status, HTTP_STATUS.CREATED);
    assert.strictEqual(res.body.name, 'Caja');
    assert.strictEqual(res.body.status, PRODUCT_STATUS.AVAILABLE);
    assert.ok(res.body._id);
  });

  it('POST /products computes OUT_OF_STOCK when stock is 0', async () => {
    const res = await request(app)
      .post('/products')
      .send({ name: 'SinStock', description: 'Sin stock', price: 50, stock: 0 });
    assert.strictEqual(res.status, HTTP_STATUS.CREATED);
    assert.strictEqual(res.body.status, PRODUCT_STATUS.OUT_OF_STOCK);
  });

  it('POST /products returns 400 for invalid price', async () => {
    const res = await request(app)
      .post('/products')
      .send({ name: 'Malo', description: 'd', price: -1, stock: 1 });
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.PRICE_INVALID);
  });

  it('POST /products returns 400 for missing body', async () => {
    const res = await request(app).post('/products').send({});
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.NAME_REQUIRED);
  });

  it('GET /products/:id returns product by id', async () => {
    const createRes = await request(app)
      .post('/products')
      .send({ name: 'GetMe', description: 'd', price: 10, stock: 2 });
    const res = await request(app).get(`/products/${createRes.body._id}`);
    assert.strictEqual(res.status, HTTP_STATUS.OK);
    assert.strictEqual(res.body.name, 'GetMe');
  });

  it('GET /products/:id returns 400 for invalid ObjectId', async () => {
    const res = await request(app).get('/products/abc');
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.INVALID_ID);
  });

  it('GET /products/:id returns 404 for non-existent id', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/products/${fakeId}`);
    assert.strictEqual(res.status, HTTP_STATUS.NOT_FOUND);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.PRODUCT_NOT_FOUND);
  });

  it('PUT /products/:id recalculates status', async () => {
    const createRes = await request(app)
      .post('/products')
      .send({ name: 'UpdateMe', description: 'd', price: 10, stock: 5 });
    const res = await request(app)
      .put(`/products/${createRes.body._id}`)
      .send({ stock: 0 });
    assert.strictEqual(res.status, HTTP_STATUS.OK);
    assert.strictEqual(res.body.status, PRODUCT_STATUS.OUT_OF_STOCK);
  });

  it('DELETE /products/:id removes product and returns 204', async () => {
    const createRes = await request(app)
      .post('/products')
      .send({ name: 'ToDelete', description: 'd', price: 10, stock: 1 });
    const res = await request(app).delete(`/products/${createRes.body._id}`);
    assert.strictEqual(res.status, HTTP_STATUS.NO_CONTENT);

    const getRes = await request(app).get(`/products/${createRes.body._id}`);
    assert.strictEqual(getRes.status, HTTP_STATUS.NOT_FOUND);
  });

  it('DELETE /products/:id returns 404 for non-existent id', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).delete(`/products/${fakeId}`);
    assert.strictEqual(res.status, HTTP_STATUS.NOT_FOUND);
  });
});
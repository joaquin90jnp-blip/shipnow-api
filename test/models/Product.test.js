import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { Product } from '../../src/models/Product.js';
import { connectDB } from '../../src/config/db.js';
import { validateConfig } from '../../src/config/env.config.js';
import { PRODUCT_STATUS } from '../../src/constants/index.js';

describe('Product model', () => {
  before(async () => {
    const config = validateConfig({
      PORT: '3000',
      MONGODB_URI: 'mongodb://localhost:27017/shipnow_test',
      NODE_ENV: 'test'
    });
    await connectDB(config.MONGODB_URI);
    await Product.deleteMany({});
  });
  after(async () => {
    await mongoose.disconnect();
  });
  it('creates a product with required fields', async () => {
    const product = await Product.create({
      name: 'Test Product',
      description: 'Test description',
      price: 100,
      stock: 10,
      status: PRODUCT_STATUS.AVAILABLE,
    });
    assert.strictEqual(product.name, 'Test Product');
    assert.strictEqual(product.price, 100);
    assert.strictEqual(product.stock, 10);
  });
  it('defaults status to AVAILABLE', async () => {
    const product = await Product.create({
      name: 'Default Status',
      description: 'Test',
      price: 50,
      stock: 5,
    });
    assert.strictEqual(product.status, PRODUCT_STATUS.AVAILABLE);
  });
});
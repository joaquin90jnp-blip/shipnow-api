import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { ProductRepository } from '../../src/repositories/ProductRepository.js';
import { Product } from '../../src/models/Product.js';
import { connectDB } from '../../src/config/db.js';
import { validateConfig } from '../../src/config/env.config.js';
import { PRODUCT_STATUS } from '../../src/constants/index.js';

describe('ProductRepository', () => {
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
  it('findAll returns products with default projection', async () => {
    await Product.create({ name: 'P1', description: 'd', price: 10, stock: 5 });
    await Product.create({ name: 'P2', description: 'd', price: 20, stock: 0, status: PRODUCT_STATUS.OUT_OF_STOCK });
    const products = await ProductRepository.findAll();
    assert.strictEqual(products.length, 2);
    assert.ok(!products[0].__v);
  });
  it('findById returns product or null', async () => {
    const created = await Product.create({ name: 'FindMe', description: 'd', price: 10, stock: 5 });
    const found = await ProductRepository.findById(created._id);
    assert.strictEqual(found.name, 'FindMe');
    const notFound = await ProductRepository.findById(new mongoose.Types.ObjectId());
    assert.strictEqual(notFound, null);
  });
  it('create persists product', async () => {
    const product = await ProductRepository.create({ name: 'New', description: 'd', price: 15, stock: 3 });
    assert.strictEqual(product.name, 'New');
    assert.ok(product._id);
  });
  it('update modifies product', async () => {
    const created = await Product.create({ name: 'Old', description: 'd', price: 10, stock: 5 });
    const updated = await ProductRepository.update(created._id, { price: 20 });
    assert.strictEqual(updated.price, 20);
  });
  it('delete removes product', async () => {
    const created = await Product.create({ name: 'ToDelete', description: 'd', price: 10, stock: 5 });
    await ProductRepository.delete(created._id);
    const found = await ProductRepository.findById(created._id);
    assert.strictEqual(found, null);
  });
});
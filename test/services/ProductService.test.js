import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { ProductService } from '../../src/services/ProductService.js';
import { Product } from '../../src/models/Product.js';
import { connectDB } from '../../src/config/db.js';
import { validateConfig } from '../../src/config/env.config.js';
import { PRODUCT_STATUS, HTTP_STATUS, ERROR_MESSAGES } from '../../src/constants/index.js';

const expectAppError = (message, statusCode) => (error) =>
  error.message === message && error.statusCode === statusCode;

describe('ProductService', () => {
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
  it('getAll returns only available products by default', async () => {
    await Product.create({ name: 'Available', description: 'd', price: 10, stock: 5, status: PRODUCT_STATUS.AVAILABLE });
    await Product.create({ name: 'OutOfStock', description: 'd', price: 10, stock: 0, status: PRODUCT_STATUS.OUT_OF_STOCK });
    const products = await ProductService.getAll();
    assert.strictEqual(products.length, 1);
    assert.strictEqual(products[0].name, 'Available');
  });
  it('getAll with includeUnavailable returns all', async () => {
    const products = await ProductService.getAll({ includeUnavailable: true });
    assert.strictEqual(products.length, 2);
  });
  it('getById throws 404 if not found', async () => {
    await assert.rejects(
      ProductService.getById(new mongoose.Types.ObjectId()),
      expectAppError(ERROR_MESSAGES.PRODUCT_NOT_FOUND, HTTP_STATUS.NOT_FOUND)
    );
  });
  it('getById rejects invalid ObjectId with 400', async () => {
    await assert.rejects(
      ProductService.getById('no-es-un-id'),
      expectAppError(ERROR_MESSAGES.INVALID_ID, HTTP_STATUS.BAD_REQUEST)
    );
  });
  it('create validates price and stock are non-negative', async () => {
    await assert.rejects(
      ProductService.create({ name: 'Test', description: 'd', price: -5, stock: 10 }),
      expectAppError(ERROR_MESSAGES.PRICE_INVALID, HTTP_STATUS.BAD_REQUEST)
    );
    await assert.rejects(
      ProductService.create({ name: 'Test', description: 'd', price: 10, stock: -1 }),
      expectAppError(ERROR_MESSAGES.STOCK_INVALID, HTTP_STATUS.BAD_REQUEST)
    );
  });
  it('create computes status from stock', async () => {
    const available = await ProductService.create({ name: 'ConStock', description: 'd', price: 10, stock: 5 });
    assert.strictEqual(available.status, PRODUCT_STATUS.AVAILABLE);
    const outOfStock = await ProductService.create({ name: 'SinStock', description: 'd', price: 10, stock: 0 });
    assert.strictEqual(outOfStock.status, PRODUCT_STATUS.OUT_OF_STOCK);
  });
  it('update recalculates status based on stock', async () => {
    const created = await ProductService.create({ name: 'StockTest', description: 'd', price: 10, stock: 5 });
    assert.strictEqual(created.status, PRODUCT_STATUS.AVAILABLE);
    const updated = await ProductService.update(created._id, { stock: 0 });
    assert.strictEqual(updated.status, PRODUCT_STATUS.OUT_OF_STOCK);
  });
  it('update rejects invalid ObjectId with 400', async () => {
    await assert.rejects(
      ProductService.update('abc', { price: 1 }),
      expectAppError(ERROR_MESSAGES.INVALID_ID, HTTP_STATUS.BAD_REQUEST)
    );
  });
  it('delete removes product', async () => {
    const created = await ProductService.create({ name: 'ToDelete', description: 'd', price: 10, stock: 5 });
    await ProductService.delete(created._id);
    await assert.rejects(
      ProductService.getById(created._id),
      expectAppError(ERROR_MESSAGES.PRODUCT_NOT_FOUND, HTTP_STATUS.NOT_FOUND)
    );
  });
  it('delete rejects invalid ObjectId with 400', async () => {
    await assert.rejects(
      ProductService.delete('abc'),
      expectAppError(ERROR_MESSAGES.INVALID_ID, HTTP_STATUS.BAD_REQUEST)
    );
  });
});
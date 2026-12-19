import assert from 'node:assert/strict';
import test from 'node:test';

import express from 'express';

import { createProductController } from '../src/controllers/productController.js';
import productRoutes, {
  createProductRouter,
} from '../src/routes/productRoutes.js';

const PRODUCTS = [
  { id: 'product-1', name: 'Product 1' },
  { id: 'product-2', name: 'Product 2' },
];

function createFakeService() {
  const calls = [];

  return {
    calls,
    async findAll() {
      calls.push({ method: 'findAll', args: [] });
      return PRODUCTS;
    },
    async findById(id) {
      calls.push({ method: 'findById', args: [id] });
      if (id === 'boom') {
        const error = new Error('Service unavailable');
        error.statusCode = 503;
        throw error;
      }
      return { id, name: `Product ${id}` };
    },
    async create(data) {
      calls.push({ method: 'create', args: [data] });
      return { id: 'new-id', ...data };
    },
    async updateById(id, data) {
      calls.push({ method: 'updateById', args: [id, data] });
      return { id, ...data };
    },
    async deleteById(id) {
      calls.push({ method: 'deleteById', args: [id] });
      return undefined;
    },
  };
}

async function startTestServer(t) {
  const service = createFakeService();
  const app = express();
  const controller = createProductController(service);

  app.use(express.json());
  app.use('/api/products', createProductRouter(controller));
  app.use((error, _request, response, _next) => {
    const statusCode = Number.isInteger(error.statusCode)
      ? error.statusCode
      : 500;
    response.status(statusCode).json({ error: error.message });
  });

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
    instance.once('error', reject);
  });

  t.after(() => {
    const closed = new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    return closed;
  });

  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}/api/products`,
    service,
  };
}

test('exports the router factory and default router', () => {
  assert.equal(typeof createProductRouter, 'function');
  assert.ok(productRoutes);
});

test('GET / returns the product list with status 200', async (t) => {
  const { baseUrl, service } = await startTestServer(t);

  const response = await fetch(`${baseUrl}/`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), PRODUCTS);
  assert.deepEqual(service.calls, [{ method: 'findAll', args: [] }]);
});

test('GET /:id returns the requested product with status 200', async (t) => {
  const { baseUrl, service } = await startTestServer(t);

  const response = await fetch(`${baseUrl}/product-1`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    id: 'product-1',
    name: 'Product product-1',
  });
  assert.deepEqual(service.calls, [
    { method: 'findById', args: ['product-1'] },
  ]);
});

test('POST / forwards the JSON body and returns status 201', async (t) => {
  const { baseUrl, service } = await startTestServer(t);
  const body = { name: 'New product', price: 10, stock: 3 };

  const response = await fetch(`${baseUrl}/`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { id: 'new-id', ...body });
  assert.deepEqual(service.calls, [{ method: 'create', args: [body] }]);
});

test('PATCH /:id forwards the id and JSON body and returns status 200', async (t) => {
  const { baseUrl, service } = await startTestServer(t);
  const body = { name: 'Updated product', price: 20 };

  const response = await fetch(`${baseUrl}/product-1`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: 'product-1', ...body });
  assert.deepEqual(service.calls, [
    { method: 'updateById', args: ['product-1', body] },
  ]);
});

test('DELETE /:id forwards the id and returns status 204 without a body', async (t) => {
  const { baseUrl, service } = await startTestServer(t);

  const response = await fetch(`${baseUrl}/product-1`, { method: 'DELETE' });

  assert.equal(response.status, 204);
  assert.equal(await response.text(), '');
  assert.deepEqual(service.calls, [
    { method: 'deleteById', args: ['product-1'] },
  ]);
});

test('errors propagated by the controller reach the test error middleware', async (t) => {
  const { baseUrl } = await startTestServer(t);

  const response = await fetch(`${baseUrl}/boom`);

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: 'Service unavailable' });
});

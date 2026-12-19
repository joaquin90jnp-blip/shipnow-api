import assert from 'node:assert/strict';
import test from 'node:test';

import mongoose from 'mongoose';

import defaultApp, { app, createApp } from '../src/app.js';
import { HttpError } from '../src/utils/httpError.js';

const ERROR_FACTORIES = {
  http: () => new HttpError(418, 'TEAPOT', 'Mensaje original'),
  cast: () => new mongoose.Error.CastError('ObjectId', 'invalid-id', 'id'),
  validation: () => new mongoose.Error.ValidationError(),
  duplicate: () => Object.assign(new Error('duplicate key'), { code: 11000 }),
  unknown: () => new Error('secret-interno'),
};

function createFakeRouter(resource) {
  return function fakeRouter(request, response, next) {
    const resourcePath = `/api/${resource}`;

    if (request.originalUrl === resourcePath) {
      response.status(200).json({ resource });
      return;
    }

    const errorPath = `${resourcePath}/error/`;
    if (request.originalUrl.startsWith(errorPath)) {
      const errorType = request.originalUrl.slice(errorPath.length);
      const createError = ERROR_FACTORIES[errorType];
      if (createError) {
        next(createError());
        return;
      }
    }

    next();
  };
}

async function startTestServer(t) {
  const application = createApp({
    productRoutes: createFakeRouter('products'),
    userRoutes: createFakeRouter('users'),
  });

  const server = await new Promise((resolve, reject) => {
    const instance = application.listen(0, '127.0.0.1', () => resolve(instance));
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
  return `http://127.0.0.1:${port}`;
}

function assertErrorBody(body, expectedCode) {
  assert.deepEqual(Object.keys(body), ['error']);
  assert.equal(body.error.code, expectedCode);
  assert.equal(typeof body.error.message, 'string');
  assert.ok(body.error.message.length > 0);
}

test('exports the app factory and default app instance', () => {
  assert.equal(typeof createApp, 'function');
  assert.ok(app);
  assert.equal(defaultApp, app);
});

test('mounts the product router under /api/products', async (t) => {
  const baseUrl = await startTestServer(t);

  const response = await fetch(`${baseUrl}/api/products`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { resource: 'products' });
});

test('mounts the user router under /api/users', async (t) => {
  const baseUrl = await startTestServer(t);

  const response = await fetch(`${baseUrl}/api/users`);

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { resource: 'users' });
});

test('returns a structured 404 for an unknown route', async (t) => {
  const baseUrl = await startTestServer(t);

  const response = await fetch(`${baseUrl}/unknown`);

  assert.equal(response.status, 404);
  assertErrorBody(await response.json(), 'NOT_FOUND');
});

test('preserves the status, code, and message of an HttpError', async (t) => {
  const baseUrl = await startTestServer(t);

  const response = await fetch(`${baseUrl}/api/products/error/http`);

  assert.equal(response.status, 418);
  assert.deepEqual(await response.json(), {
    error: {
      code: 'TEAPOT',
      message: 'Mensaje original',
    },
  });
});

test('maps a CastError to 400 INVALID_ID', async (t) => {
  const baseUrl = await startTestServer(t);

  const response = await fetch(`${baseUrl}/api/products/error/cast`);

  assert.equal(response.status, 400);
  assertErrorBody(await response.json(), 'INVALID_ID');
});

test('maps a Mongoose ValidationError to 400 VALIDATION_ERROR', async (t) => {
  const baseUrl = await startTestServer(t);

  const response = await fetch(`${baseUrl}/api/products/error/validation`);

  assert.equal(response.status, 400);
  assertErrorBody(await response.json(), 'VALIDATION_ERROR');
});

test('maps a duplicate key error to 409 CONFLICT', async (t) => {
  const baseUrl = await startTestServer(t);

  const response = await fetch(`${baseUrl}/api/products/error/duplicate`);

  assert.equal(response.status, 409);
  assertErrorBody(await response.json(), 'CONFLICT');
});

test('maps malformed JSON to 400 INVALID_JSON', async (t) => {
  const baseUrl = await startTestServer(t);

  const response = await fetch(`${baseUrl}/api/products`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"name":',
  });

  assert.equal(response.status, 400);
  assertErrorBody(await response.json(), 'INVALID_JSON');
});

test('maps an unknown error to 500 without leaking its internal message', async (t) => {
  const baseUrl = await startTestServer(t);

  const response = await fetch(`${baseUrl}/api/products/error/unknown`);
  const rawBody = await response.text();
  const body = JSON.parse(rawBody);

  assert.equal(response.status, 500);
  assertErrorBody(body, 'INTERNAL_ERROR');
  assert.doesNotMatch(rawBody, /secret-interno/);
});

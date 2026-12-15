import { describe, it } from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { HTTP_STATUS, ERROR_MESSAGES } from '../src/constants/index.js';

describe('app', () => {
  it('mounts /products route (validation error before DB access)', async () => {
    const app = createApp();
    const res = await request(app).post('/products').send({});
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
  });

  it('mounts /users route (validation error before DB access)', async () => {
    const app = createApp();
    const res = await request(app).post('/users').send({});
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
  });

  it('returns 404 with standardized message for unknown routes', async () => {
    const app = createApp();
    const res = await request(app).get('/unknown');
    assert.strictEqual(res.status, HTTP_STATUS.NOT_FOUND);
    assert.deepStrictEqual(res.body, { error: ERROR_MESSAGES.ROUTE_NOT_FOUND });
  });
});
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import { User } from '../../src/models/User.js';
import { connectDB } from '../../src/config/db.js';
import { validateConfig } from '../../src/config/env.config.js';
import { userRoutes } from '../../src/routes/userRoutes.js';
import { HTTP_STATUS, ERROR_MESSAGES, USER_ROLES } from '../../src/constants/index.js';

describe('userRoutes (integration)', () => {
  let app;

  before(async () => {
    const config = validateConfig({
      PORT: '3000',
      MONGODB_URI: 'mongodb://localhost:27017/shipnow_test',
      NODE_ENV: 'test'
    });
    await connectDB(config.MONGODB_URI);
    await User.deleteMany({});

    app = express();
    app.use(express.json());
    app.use('/users', userRoutes);
  });

  after(async () => {
    await mongoose.disconnect();
  });

  it('GET /users returns 200 with empty array initially', async () => {
    const res = await request(app).get('/users');
    assert.strictEqual(res.status, HTTP_STATUS.OK);
    assert.deepStrictEqual(res.body, []);
  });

  it('POST /users creates user and returns 201 without passwordHash', async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: 'Ana', email: 'ana@example.com', password: 'secret123' });
    assert.strictEqual(res.status, HTTP_STATUS.CREATED);
    assert.strictEqual(res.body.name, 'Ana');
    assert.strictEqual(res.body.email, 'ana@example.com');
    assert.strictEqual(res.body.role, USER_ROLES.USER);
    assert.ok(res.body._id);
    assert.strictEqual(res.body.passwordHash, undefined);
    assert.strictEqual(res.body.password, undefined);
  });

  it('POST /users returns 400 for missing name', async () => {
    const res = await request(app)
      .post('/users')
      .send({ email: 'noname@example.com', password: 'secret' });
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.NAME_REQUIRED);
  });

  it('POST /users returns 400 for missing email', async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: 'NoEmail', password: 'secret' });
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.EMAIL_REQUIRED);
  });

  it('POST /users returns 400 for missing password', async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: 'NoPass', email: 'nopass@example.com' });
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.PASSWORD_REQUIRED);
  });

  it('POST /users returns 400 for duplicate email', async () => {
    await request(app)
      .post('/users')
      .send({ name: 'First', email: 'dup@example.com', password: 'secret' });
    const res = await request(app)
      .post('/users')
      .send({ name: 'Second', email: 'dup@example.com', password: 'secret' });
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED);
  });

  it('POST /users returns 400 for invalid role', async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: 'BadRole', email: 'badrole@example.com', password: 'secret', role: 'SUPER_ADMIN' });
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.INVALID_ROLE);
  });

  it('GET /users/:id returns user by id', async () => {
    const createRes = await request(app)
      .post('/users')
      .send({ name: 'GetMe', email: 'getme@example.com', password: 'secret' });
    const userId = createRes.body._id;

    const res = await request(app).get(`/users/${userId}`);
    assert.strictEqual(res.status, HTTP_STATUS.OK);
    assert.strictEqual(res.body.name, 'GetMe');
    assert.strictEqual(res.body.email, 'getme@example.com');
    assert.strictEqual(res.body.passwordHash, undefined);
  });

  it('GET /users/:id returns 400 for invalid ObjectId', async () => {
    const res = await request(app).get('/users/abc');
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.INVALID_ID);
  });

  it('GET /users/:id returns 404 for non-existent id', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/users/${fakeId}`);
    assert.strictEqual(res.status, HTTP_STATUS.NOT_FOUND);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.USER_NOT_FOUND);
  });

  it('PUT /users/:id updates user and returns updated data', async () => {
    const createRes = await request(app)
      .post('/users')
      .send({ name: 'Original', email: 'original@example.com', password: 'secret' });
    const userId = createRes.body._id;

    const res = await request(app)
      .put(`/users/${userId}`)
      .send({ name: 'Updated', role: USER_ROLES.ADMIN });
    assert.strictEqual(res.status, HTTP_STATUS.OK);
    assert.strictEqual(res.body.name, 'Updated');
    assert.strictEqual(res.body.role, USER_ROLES.ADMIN);
    assert.strictEqual(res.body.email, 'original@example.com');
    assert.strictEqual(res.body.passwordHash, undefined);
  });

  it('PUT /users/:id returns 404 for non-existent id', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app)
      .put(`/users/${fakeId}`)
      .send({ name: 'X' });
    assert.strictEqual(res.status, HTTP_STATUS.NOT_FOUND);
  });

  it('PUT /users/:id returns 400 for duplicate email', async () => {
    await request(app)
      .post('/users')
      .send({ name: 'User1', email: 'user1@example.com', password: 'secret' });
    const createRes = await request(app)
      .post('/users')
      .send({ name: 'User2', email: 'user2@example.com', password: 'secret' });
    const userId = createRes.body._id;

    const res = await request(app)
      .put(`/users/${userId}`)
      .send({ email: 'user1@example.com' });
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED);
  });

  it('PUT /users/:id returns 400 for invalid role', async () => {
    const createRes = await request(app)
      .post('/users')
      .send({ name: 'User', email: 'user@example.com', password: 'secret' });
    const userId = createRes.body._id;

    const res = await request(app)
      .put(`/users/${userId}`)
      .send({ role: 'INVALID' });
    assert.strictEqual(res.status, HTTP_STATUS.BAD_REQUEST);
    assert.strictEqual(res.body.error, ERROR_MESSAGES.INVALID_ROLE);
  });

  it('DELETE /users/:id removes user and returns 204', async () => {
    const createRes = await request(app)
      .post('/users')
      .send({ name: 'ToDelete', email: 'delete@example.com', password: 'secret' });
    const userId = createRes.body._id;

    const res = await request(app).delete(`/users/${userId}`);
    assert.strictEqual(res.status, HTTP_STATUS.NO_CONTENT);

    const getRes = await request(app).get(`/users/${userId}`);
    assert.strictEqual(getRes.status, HTTP_STATUS.NOT_FOUND);
  });

  it('DELETE /users/:id returns 404 for non-existent id', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const res = await request(app).delete(`/users/${fakeId}`);
    assert.strictEqual(res.status, HTTP_STATUS.NOT_FOUND);
  });
});
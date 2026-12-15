import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { UserService } from '../../src/services/UserService.js';
import { User } from '../../src/models/User.js';
import { connectDB } from '../../src/config/db.js';
import { validateConfig } from '../../src/config/env.config.js';
import { verifyPassword } from '../../src/utils/password.js';
import { USER_ROLES, HTTP_STATUS, ERROR_MESSAGES } from '../../src/constants/index.js';

const expectAppError = (message, statusCode) => (error) =>
  error.message === message && error.statusCode === statusCode;

describe('UserService', () => {
  before(async () => {
    const config = validateConfig({
      PORT: '3000',
      MONGODB_URI: 'mongodb://localhost:27017/shipnow_test',
      NODE_ENV: 'test'
    });
    await connectDB(config.MONGODB_URI);
    await User.deleteMany({});
  });
  after(async () => {
    await mongoose.disconnect();
  });
  it('create defaults role to USER', async () => {
    const user = await UserService.create({ name: 'Ana', email: 'ana@example.com', password: 'secret' });
    assert.strictEqual(user.role, USER_ROLES.USER);
  });
  it('create does not expose passwordHash', async () => {
    const user = await UserService.create({ name: 'SinHash', email: 'sinhash@example.com', password: 'secret' });
    assert.strictEqual(user.passwordHash, undefined);
  });
  it('create hashes the password with scrypt', async () => {
    await UserService.create({ name: 'Hash', email: 'hash@example.com', password: 'secreto' });
    const stored = await User.findOne({ email: 'hash@example.com' }).select('+passwordHash').lean();
    assert.ok(stored.passwordHash.includes(':'));
    assert.notStrictEqual(stored.passwordHash, 'secreto');
    assert.strictEqual(verifyPassword('secreto', stored.passwordHash), true);
    assert.strictEqual(verifyPassword('otro', stored.passwordHash), false);
  });
  it('create rejects duplicated email with 400', async () => {
    await UserService.create({ name: 'Dup', email: 'dup@example.com', password: 'secret' });
    await assert.rejects(
      UserService.create({ name: 'Dup2', email: 'dup@example.com', password: 'secret' }),
      expectAppError(ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED, HTTP_STATUS.BAD_REQUEST)
    );
  });
  it('create rejects invalid role with 400', async () => {
    await assert.rejects(
      UserService.create({ name: 'Raro', email: 'raro@example.com', password: 'secret', role: 'SUPER' }),
      expectAppError(ERROR_MESSAGES.INVALID_ROLE, HTTP_STATUS.BAD_REQUEST)
    );
  });
  it('create rejects missing password with 400', async () => {
    await assert.rejects(
      UserService.create({ name: 'SinPass', email: 'sinpass@example.com' }),
      expectAppError(ERROR_MESSAGES.PASSWORD_REQUIRED, HTTP_STATUS.BAD_REQUEST)
    );
  });
  it('update hashes a new password', async () => {
    const created = await UserService.create({ name: 'Cambio', email: 'cambio@example.com', password: 'viejo' });
    await UserService.update(created._id, { password: 'nuevo' });
    const stored = await User.findOne({ email: 'cambio@example.com' }).select('+passwordHash').lean();
    assert.strictEqual(verifyPassword('nuevo', stored.passwordHash), true);
    assert.strictEqual(verifyPassword('viejo', stored.passwordHash), false);
  });
  it('update rejects invalid role with 400', async () => {
    const created = await UserService.create({ name: 'Rol', email: 'rol@example.com', password: 'secret' });
    await assert.rejects(
      UserService.update(created._id, { role: 'SUPER' }),
      expectAppError(ERROR_MESSAGES.INVALID_ROLE, HTTP_STATUS.BAD_REQUEST)
    );
  });
  it('getById throws 404 when missing', async () => {
    await assert.rejects(
      UserService.getById(new mongoose.Types.ObjectId()),
      expectAppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND)
    );
  });
  it('getById rejects invalid ObjectId with 400', async () => {
    await assert.rejects(
      UserService.getById('abc'),
      expectAppError(ERROR_MESSAGES.INVALID_ID, HTTP_STATUS.BAD_REQUEST)
    );
  });
  it('delete removes user', async () => {
    const created = await UserService.create({ name: 'Tmp', email: 'tmp@example.com', password: 'secret' });
    await UserService.delete(created._id);
    await assert.rejects(
      UserService.getById(created._id),
      expectAppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND)
    );
  });
  it('delete rejects invalid ObjectId with 400', async () => {
    await assert.rejects(
      UserService.delete('abc'),
      expectAppError(ERROR_MESSAGES.INVALID_ID, HTTP_STATUS.BAD_REQUEST)
    );
  });
});
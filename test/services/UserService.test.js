import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { UserService } from '../../src/services/UserService.js';
import { User } from '../../src/models/User.js';
import { connectDB } from '../../src/config/db.js';
import { validateConfig } from '../../src/config/env.config.js';
import { USER_ROLES, HTTP_STATUS, ERROR_MESSAGES } from '../../src/constants/index.js';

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
    const user = await UserService.create({ name: 'Ana', email: 'ana@example.com', passwordHash: 'secret' });
    assert.strictEqual(user.role, USER_ROLES.USER);
  });
  it('create rejects duplicated email with 400', async () => {
    await UserService.create({ name: 'Dup', email: 'dup@example.com', passwordHash: 'secret' });
    await assert.rejects(
      UserService.create({ name: 'Dup2', email: 'dup@example.com', passwordHash: 'secret' }),
      (error) => error.message === ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED && error.statusCode === HTTP_STATUS.BAD_REQUEST
    );
  });
  it('create rejects invalid role with 400', async () => {
    await assert.rejects(
      UserService.create({ name: 'Raro', email: 'raro@example.com', passwordHash: 'secret', role: 'SUPER' }),
      (error) => error.message === ERROR_MESSAGES.INVALID_ROLE && error.statusCode === HTTP_STATUS.BAD_REQUEST
    );
  });
  it('getById throws 404 when missing', async () => {
    await assert.rejects(
      UserService.getById(new mongoose.Types.ObjectId()),
      (error) => error.message === ERROR_MESSAGES.USER_NOT_FOUND && error.statusCode === HTTP_STATUS.NOT_FOUND
    );
  });
  it('delete removes user', async () => {
    const created = await UserService.create({ name: 'Tmp', email: 'tmp@example.com', passwordHash: 'secret' });
    await UserService.delete(created._id);
    await assert.rejects(
      UserService.getById(created._id),
      (error) => error.statusCode === HTTP_STATUS.NOT_FOUND
    );
  });
});
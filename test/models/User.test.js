import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { User } from '../../src/models/User.js';
import { connectDB } from '../../src/config/db.js';
import { validateConfig } from '../../src/config/env.config.js';
import { USER_ROLES } from '../../src/constants/index.js';

describe('User model', () => {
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
  it('defaults role to USER', async () => {
    const user = await User.create({ name: 'Ana', email: 'ana@example.com', passwordHash: 'secret' });
    assert.strictEqual(user.role, USER_ROLES.USER);
  });
  it('serializes without passwordHash', async () => {
    const user = await User.create({ name: 'Beto', email: 'beto@example.com', passwordHash: 'secret' });
    const json = user.toJSON();
    assert.strictEqual(json.passwordHash, undefined);
    assert.strictEqual(json.email, 'beto@example.com');
  });
});
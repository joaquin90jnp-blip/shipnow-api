import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { connectDB } from '../../src/config/db.js';
import { validateConfig } from '../../src/config/env.config.js';

describe('db connection', () => {
  before(async () => {
    const config = validateConfig({
      PORT: '3000',
      MONGODB_URI: 'mongodb://localhost:27017/shipnow_test',
      NODE_ENV: 'test'
    });
    await connectDB(config.MONGODB_URI);
  });
  after(async () => {
    await mongoose.disconnect();
  });
  it('connects to MongoDB and returns mongoose instance', () => {
    assert.strictEqual(mongoose.connection.readyState, 1);
  });
});
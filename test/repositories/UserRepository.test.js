import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import { UserRepository } from '../../src/repositories/UserRepository.js';
import { User } from '../../src/models/User.js';
import { connectDB } from '../../src/config/db.js';
import { validateConfig } from '../../src/config/env.config.js';
import { USER_ROLES } from '../../src/constants/index.js';

describe('UserRepository', () => {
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

  it('findAll returns users without passwordHash and __v', async () => {
    await User.create({ name: 'User1', email: 'user1@example.com', passwordHash: 'hash1' });
    await User.create({ name: 'User2', email: 'user2@example.com', passwordHash: 'hash2', role: USER_ROLES.ADMIN });
    const users = await UserRepository.findAll();
    assert.strictEqual(users.length, 2);
    for (const user of users) {
      assert.strictEqual(user.passwordHash, undefined);
      assert.strictEqual(user.__v, undefined);
    }
  });

  it('findById returns user without passwordHash or null', async () => {
    const created = await User.create({ name: 'FindMe', email: 'find@example.com', passwordHash: 'secret' });
    const found = await UserRepository.findById(created._id);
    assert.strictEqual(found.name, 'FindMe');
    assert.strictEqual(found.passwordHash, undefined);
    assert.strictEqual(found.__v, undefined);
    const notFound = await UserRepository.findById(new mongoose.Types.ObjectId());
    assert.strictEqual(notFound, null);
  });

  it('findByEmail returns user without passwordHash or null', async () => {
    await User.create({ name: 'EmailUser', email: 'email@example.com', passwordHash: 'secret' });
    const found = await UserRepository.findByEmail('email@example.com');
    assert.strictEqual(found.name, 'EmailUser');
    assert.strictEqual(found.passwordHash, undefined);
    const notFound = await UserRepository.findByEmail('nonexistent@example.com');
    assert.strictEqual(notFound, null);
  });

  it('create persists user and does not return passwordHash', async () => {
    const user = await UserRepository.create({
      name: 'NewUser',
      email: 'new@example.com',
      passwordHash: 'hash',
      role: USER_ROLES.ADMIN,
    });
    assert.strictEqual(user.name, 'NewUser');
    assert.strictEqual(user.email, 'new@example.com');
    assert.strictEqual(user.role, USER_ROLES.ADMIN);
    assert.ok(user._id);
    assert.strictEqual(user.passwordHash, undefined);
  });

  it('update modifies user and returns without passwordHash', async () => {
    const created = await User.create({ name: 'Old', email: 'old@example.com', passwordHash: 'secret' });
    const updated = await UserRepository.update(created._id, { name: 'Updated', role: USER_ROLES.ADMIN });
    assert.strictEqual(updated.name, 'Updated');
    assert.strictEqual(updated.role, USER_ROLES.ADMIN);
    assert.strictEqual(updated.passwordHash, undefined);
  });

  it('update returns null for non-existent id', async () => {
    const result = await UserRepository.update(new mongoose.Types.ObjectId(), { name: 'X' });
    assert.strictEqual(result, null);
  });

  it('delete removes user and returns deleted doc without passwordHash', async () => {
    const created = await User.create({ name: 'ToDelete', email: 'delete@example.com', passwordHash: 'secret' });
    const deleted = await UserRepository.delete(created._id);
    assert.strictEqual(deleted.name, 'ToDelete');
    assert.strictEqual(deleted.passwordHash, undefined);
    const found = await UserRepository.findById(created._id);
    assert.strictEqual(found, null);
  });

  it('delete returns null for non-existent id', async () => {
    const result = await UserRepository.delete(new mongoose.Types.ObjectId());
    assert.strictEqual(result, null);
  });

  it('does not contain business logic (duplicate email is rejected by the DB)', async () => {
    await UserRepository.create({ name: 'A', email: 'dup@test.com', passwordHash: 'h' });
    await assert.rejects(
      UserRepository.create({ name: 'B', email: 'dup@test.com', passwordHash: 'h' }),
      /E11000 duplicate key/
    );
  });
});
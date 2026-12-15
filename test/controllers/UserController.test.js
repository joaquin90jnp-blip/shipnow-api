import { describe, it, mock } from 'node:test';
import assert from 'node:assert';
import { UserController } from '../../src/controllers/UserController.js';
import { AppError } from '../../src/errors/AppError.js';
import { ERROR_MESSAGES, HTTP_STATUS } from '../../src/constants/index.js';

describe('UserController', () => {
  it('getAll calls service and returns 200', async () => {
    const mockService = { getAll: mock.fn(() => [{ name: 'User1' }, { name: 'User2' }]) };
    const controller = new UserController(mockService);
    const req = { query: {} };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.getAll(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.OK]);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [[{ name: 'User1' }, { name: 'User2' }]]);
  });

  it('getById returns user on success', async () => {
    const mockService = { getById: mock.fn(() => ({ name: 'User1', _id: '1' })) };
    const controller = new UserController(mockService);
    const req = { params: { id: '1' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.getById(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.OK]);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [{ name: 'User1', _id: '1' }]);
  });

  it('getById returns 404 when service throws not found', async () => {
    const mockService = {
      getById: mock.fn(() => { throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND); }),
    };
    const controller = new UserController(mockService);
    const req = { params: { id: '123' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.getById(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.NOT_FOUND]);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [{ error: ERROR_MESSAGES.USER_NOT_FOUND }]);
  });

  it('create returns 201 on success', async () => {
    const mockService = { create: mock.fn(() => ({ name: 'New', _id: '1', email: 'new@example.com' })) };
    const controller = new UserController(mockService);
    const req = { body: { name: 'New', email: 'new@example.com', password: 'secret' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.create(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.CREATED]);
  });

  it('create returns 400 on validation error', async () => {
    const mockService = {
      create: mock.fn(() => { throw new AppError(ERROR_MESSAGES.EMAIL_REQUIRED, HTTP_STATUS.BAD_REQUEST); }),
    };
    const controller = new UserController(mockService);
    const req = { body: { name: 'NoEmail' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.create(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.BAD_REQUEST]);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [{ error: ERROR_MESSAGES.EMAIL_REQUIRED }]);
  });

  it('create returns 400 on duplicate email', async () => {
    const mockService = {
      create: mock.fn(() => { throw new AppError(ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED, HTTP_STATUS.BAD_REQUEST); }),
    };
    const controller = new UserController(mockService);
    const req = { body: { name: 'Dup', email: 'dup@example.com', password: 'secret' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.create(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.BAD_REQUEST]);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [{ error: ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED }]);
  });

  it('create returns 400 on invalid role', async () => {
    const mockService = {
      create: mock.fn(() => { throw new AppError(ERROR_MESSAGES.INVALID_ROLE, HTTP_STATUS.BAD_REQUEST); }),
    };
    const controller = new UserController(mockService);
    const req = { body: { name: 'R', email: 'r@x.com', password: 'p', role: 'SUPER' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.create(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.BAD_REQUEST]);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [{ error: ERROR_MESSAGES.INVALID_ROLE }]);
  });

  it('update returns updated user on success', async () => {
    const mockService = { update: mock.fn(() => ({ name: 'Updated', _id: '1' })) };
    const controller = new UserController(mockService);
    const req = { params: { id: '1' }, body: { name: 'Updated' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.update(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.OK]);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [{ name: 'Updated', _id: '1' }]);
  });

  it('update returns 404 when user not found', async () => {
    const mockService = {
      update: mock.fn(() => { throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND); }),
    };
    const controller = new UserController(mockService);
    const req = { params: { id: '999' }, body: { name: 'X' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.update(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.NOT_FOUND]);
  });

  it('update returns 400 on duplicate email', async () => {
    const mockService = {
      update: mock.fn(() => { throw new AppError(ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED, HTTP_STATUS.BAD_REQUEST); }),
    };
    const controller = new UserController(mockService);
    const req = { params: { id: '1' }, body: { email: 'existing@example.com' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.update(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.BAD_REQUEST]);
  });

  it('delete returns 204 on success', async () => {
    const mockService = { delete: mock.fn(() => ({})) };
    const controller = new UserController(mockService);
    const req = { params: { id: '1' } };
    const res = { status: mock.fn(() => res), json: mock.fn(), send: mock.fn() };
    await controller.delete(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.NO_CONTENT]);
    assert.strictEqual(res.send.mock.callCount(), 1);
  });

  it('delete returns 404 when user not found', async () => {
    const mockService = {
      delete: mock.fn(() => { throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND); }),
    };
    const controller = new UserController(mockService);
    const req = { params: { id: '999' } };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.delete(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.NOT_FOUND]);
  });

  it('returns 500 with a generic message when service throws an unexpected error', async () => {
    const mockService = { getAll: mock.fn(() => { throw new Error('boom'); }) };
    const controller = new UserController(mockService);
    const req = { query: {} };
    const res = { status: mock.fn(() => res), json: mock.fn() };
    await controller.getAll(req, res);
    assert.deepStrictEqual(res.status.mock.calls[0].arguments, [HTTP_STATUS.INTERNAL_SERVER_ERROR]);
    assert.deepStrictEqual(res.json.mock.calls[0].arguments, [{ error: ERROR_MESSAGES.INTERNAL_ERROR }]);
  });
});
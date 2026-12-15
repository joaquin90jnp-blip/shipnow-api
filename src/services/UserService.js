import { UserRepository } from '../repositories/UserRepository.js';
import { USER_ROLES, HTTP_STATUS, ERROR_MESSAGES } from '../constants/index.js';
import { AppError } from '../errors/AppError.js';
import { isValidObjectId } from '../utils/validation.js';
import { hashPassword } from '../utils/password.js';

function assertValidId(id) {
  if (!isValidObjectId(id)) throw new AppError(ERROR_MESSAGES.INVALID_ID, HTTP_STATUS.BAD_REQUEST);
}

function validateUserData(data, isUpdate = false) {
  if (!isUpdate) {
    if (!data.name?.trim()) throw new AppError(ERROR_MESSAGES.NAME_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    if (!data.email?.trim()) throw new AppError(ERROR_MESSAGES.EMAIL_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    if (typeof data.password !== 'string' || !data.password.trim()) {
      throw new AppError(ERROR_MESSAGES.PASSWORD_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    }
    if (data.role && !Object.values(USER_ROLES).includes(data.role)) {
      throw new AppError(ERROR_MESSAGES.INVALID_ROLE, HTTP_STATUS.BAD_REQUEST);
    }
  } else {
    if (data.email !== undefined && !data.email?.trim()) {
      throw new AppError(ERROR_MESSAGES.EMAIL_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    }
    if (data.password !== undefined && (typeof data.password !== 'string' || !data.password.trim())) {
      throw new AppError(ERROR_MESSAGES.PASSWORD_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    }
    if (data.role !== undefined && !Object.values(USER_ROLES).includes(data.role)) {
      throw new AppError(ERROR_MESSAGES.INVALID_ROLE, HTTP_STATUS.BAD_REQUEST);
    }
  }
}

function buildUserPayload(data) {
  const { password, passwordHash: _ignored, ...rest } = data;
  const payload = { ...rest };
  if (password !== undefined) payload.passwordHash = hashPassword(password);
  return payload;
}

export const UserService = {
  async getAll() {
    return UserRepository.findAll();
  },

  async getById(id) {
    assertValidId(id);
    const user = await UserRepository.findById(id);
    if (!user) throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    return user;
  },

  async getByEmail(email) {
    const user = await UserRepository.findByEmail(email);
    if (!user) throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    return user;
  },

  async create(data) {
    validateUserData(data);
    const existing = await UserRepository.findByEmail(data.email);
    if (existing) throw new AppError(ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED, HTTP_STATUS.BAD_REQUEST);
    const payload = buildUserPayload(data);
    return UserRepository.create({ ...payload, role: data.role || USER_ROLES.USER });
  },

  async update(id, data) {
    assertValidId(id);
    validateUserData(data, true);
    const existing = await UserRepository.findById(id);
    if (!existing) throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    if (data.email && data.email !== existing.email) {
      const emailExists = await UserRepository.findByEmail(data.email);
      if (emailExists) throw new AppError(ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED, HTTP_STATUS.BAD_REQUEST);
    }
    return UserRepository.update(id, buildUserPayload(data));
  },

  async delete(id) {
    assertValidId(id);
    const existing = await UserRepository.findById(id);
    if (!existing) throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    return UserRepository.delete(id);
  },
};
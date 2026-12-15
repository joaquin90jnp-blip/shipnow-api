import { UserRepository } from '../repositories/UserRepository.js';
import { USER_ROLES, HTTP_STATUS, ERROR_MESSAGES } from '../constants/index.js';
import { AppError } from '../errors/AppError.js';

function validateUserData(data, isUpdate = false) {
  if (!isUpdate) {
    if (!data.name?.trim()) throw new AppError(ERROR_MESSAGES.NAME_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    if (!data.email?.trim()) throw new AppError(ERROR_MESSAGES.EMAIL_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    if (!data.passwordHash?.trim()) throw new AppError(ERROR_MESSAGES.PASSWORD_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    if (data.role && !Object.values(USER_ROLES).includes(data.role)) {
      throw new AppError(ERROR_MESSAGES.INVALID_ROLE, HTTP_STATUS.BAD_REQUEST);
    }
  } else {
    if (data.email !== undefined && !data.email?.trim()) {
      throw new AppError(ERROR_MESSAGES.EMAIL_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    }
    if (data.role !== undefined && !Object.values(USER_ROLES).includes(data.role)) {
      throw new AppError(ERROR_MESSAGES.INVALID_ROLE, HTTP_STATUS.BAD_REQUEST);
    }
  }
}

export const UserService = {
  async getAll() {
    return UserRepository.findAll();
  },

  async getById(id) {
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
    return UserRepository.create({ ...data, role: data.role || USER_ROLES.USER });
  },

  async update(id, data) {
    validateUserData(data, true);
    const existing = await UserRepository.findById(id);
    if (!existing) throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    if (data.email && data.email !== existing.email) {
      const emailExists = await UserRepository.findByEmail(data.email);
      if (emailExists) throw new AppError(ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED, HTTP_STATUS.BAD_REQUEST);
    }
    return UserRepository.update(id, data);
  },

  async delete(id) {
    const existing = await UserRepository.findById(id);
    if (!existing) throw new AppError(ERROR_MESSAGES.USER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    return UserRepository.delete(id);
  },
};
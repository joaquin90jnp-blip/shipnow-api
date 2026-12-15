import { UserRepository } from '../repositories/UserRepository.js';
import { USER_ROLES } from '../constants/index.js';

function validateUserData(data, isUpdate = false) {
  if (!isUpdate) {
    if (!data.name?.trim()) throw new Error('Name is required');
    if (!data.email?.trim()) throw new Error('Email is required');
    if (!data.passwordHash?.trim()) throw new Error('Password is required');
    if (data.role && !Object.values(USER_ROLES).includes(data.role)) {
      throw new Error('Invalid role');
    }
  } else {
    if (data.email !== undefined && !data.email?.trim()) throw new Error('Email is required');
    if (data.role !== undefined && !Object.values(USER_ROLES).includes(data.role)) {
      throw new Error('Invalid role');
    }
  }
}

export const UserService = {
  async getAll() {
    return UserRepository.findAll();
  },

  async getById(id) {
    const user = await UserRepository.findById(id);
    if (!user) throw new Error('Usuario no encontrado');
    return user;
  },

  async getByEmail(email) {
    const user = await UserRepository.findByEmail(email);
    if (!user) throw new Error('Usuario no encontrado');
    return user;
  },

  async create(data) {
    validateUserData(data);
    const existing = await UserRepository.findByEmail(data.email);
    if (existing) throw new Error('Email already registered');
    return UserRepository.create({ ...data, role: data.role || USER_ROLES.USER });
  },

  async update(id, data) {
    validateUserData(data, true);
    const existing = await UserRepository.findById(id);
    if (!existing) throw new Error('Usuario no encontrado');
    if (data.email && data.email !== existing.email) {
      const emailExists = await UserRepository.findByEmail(data.email);
      if (emailExists) throw new Error('Email already registered');
    }
    return UserRepository.update(id, data);
  },

  async delete(id) {
    const existing = await UserRepository.findById(id);
    if (!existing) throw new Error('Usuario no encontrado');
    return UserRepository.delete(id);
  },
};
import {
  ROLES,
  HTTP_STATUS,
  ERROR_CODES,
  ERROR_MESSAGES,
  EMAIL_PATTERN,
} from '../constants/index.js';
import { HttpError } from '../utils/httpError.js';
import { userRepository } from '../repositories/userRepository.js';

const ALLOWED_CREATE_FIELDS = ['name', 'email', 'role'];
const ALLOWED_UPDATE_FIELDS = ['name', 'email', 'role'];

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function validationError(message) {
  return new HttpError(HTTP_STATUS.BAD_REQUEST, ERROR_CODES.VALIDATION_ERROR, message);
}

function conflictError(message) {
  return new HttpError(HTTP_STATUS.CONFLICT, ERROR_CODES.CONFLICT, message);
}

function notFoundError() {
  return new HttpError(HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.USER_NOT_FOUND);
}

function validateCreateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw validationError(ERROR_MESSAGES.BODY_MUST_BE_OBJECT);
  }

  const { name, email, role } = input;

  if (name === undefined || name === null || typeof name !== 'string' || name.trim() === '') {
    throw validationError(ERROR_MESSAGES.NAME_REQUIRED);
  }

  if (email === undefined || email === null || typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
    throw validationError(ERROR_MESSAGES.EMAIL_REQUIRED_INVALID);
  }

  if (role !== undefined && !Object.values(ROLES).includes(role)) {
    throw validationError(ERROR_MESSAGES.ROLE_INVALID);
  }
}

function validateUpdateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw validationError(ERROR_MESSAGES.BODY_MUST_BE_OBJECT);
  }

  const hasUpdatableField = ALLOWED_UPDATE_FIELDS.some((field) => input[field] !== undefined);

  if (!hasUpdatableField) {
    throw validationError(ERROR_MESSAGES.NO_UPDATABLE_FIELDS);
  }

  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || input.name.trim() === '') {
      throw validationError(ERROR_MESSAGES.NAME_EMPTY);
    }
  }

  if (input.email !== undefined) {
    if (typeof input.email !== 'string' || !EMAIL_PATTERN.test(input.email.trim())) {
      throw validationError(ERROR_MESSAGES.EMAIL_INVALID);
    }
  }

  if (input.role !== undefined && !Object.values(ROLES).includes(input.role)) {
    throw validationError(ERROR_MESSAGES.ROLE_INVALID);
  }
}

function pickAllowedFields(input, allowedFields) {
  const result = {};
  for (const field of allowedFields) {
    if (input[field] !== undefined) {
      result[field] = input[field];
    }
  }
  return result;
}

function createUserService(repository) {
  return {
    async findAll() {
      return repository.findAll();
    },

    async findById(id) {
      const user = await repository.findById(id);
      if (!user) {
        throw notFoundError();
      }
      return user;
    },

    async create(input) {
      validateCreateInput(input);

      const normalizedEmail = normalizeEmail(input.email);
      const existing = await repository.findByEmail(normalizedEmail);
      if (existing) {
        throw conflictError(ERROR_MESSAGES.EMAIL_ALREADY_REGISTERED);
      }

      const payload = pickAllowedFields(input, ALLOWED_CREATE_FIELDS);
      payload.name = payload.name.trim();
      payload.email = normalizedEmail;
      payload.role = payload.role ?? ROLES.USER;

      return repository.create(payload);
    },

    async updateById(id, input) {
      validateUpdateInput(input);

      const payload = pickAllowedFields(input, ALLOWED_UPDATE_FIELDS);

      if (payload.name !== undefined) {
        payload.name = payload.name.trim();
      }
      if (payload.email !== undefined) {
        const normalizedEmail = normalizeEmail(payload.email);
        const existing = await repository.findByEmail(normalizedEmail);
        if (existing && String(existing._id) !== String(id)) {
          throw conflictError(ERROR_MESSAGES.EMAIL_TAKEN_BY_OTHER);
        }
        payload.email = normalizedEmail;
      }

      const updated = await repository.updateById(id, payload);
      if (!updated) {
        throw notFoundError();
      }
      return updated;
    },

    async deleteById(id) {
      const deleted = await repository.deleteById(id);
      if (!deleted) {
        throw notFoundError();
      }
      return deleted;
    },
  };
}

const userService = createUserService(userRepository);

export { createUserService, userService };
export default userService;

import { ROLES } from '../constants/index.js';
import { HttpError } from '../utils/httpError.js';
import { userRepository } from '../repositories/userRepository.js';

const ALLOWED_CREATE_FIELDS = ['name', 'email', 'role'];
const ALLOWED_UPDATE_FIELDS = ['name', 'email', 'role'];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function validateCreateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'El cuerpo de la petición debe ser un objeto');
  }

  const { name, email, role } = input;

  if (name === undefined || name === null || typeof name !== 'string' || name.trim() === '') {
    throw new HttpError(400, 'VALIDATION_ERROR', 'El nombre es requerido y no puede estar vacío');
  }

  if (email === undefined || email === null || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'El email es requerido y debe tener formato válido');
  }

  if (role !== undefined && !Object.values(ROLES).includes(role)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'El rol debe ser USER o ADMIN');
  }
}

function validateUpdateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'El cuerpo de la petición debe ser un objeto');
  }

  const hasUpdatableField = ALLOWED_UPDATE_FIELDS.some((field) => input[field] !== undefined);

  if (!hasUpdatableField) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Debe proporcionar al menos un campo actualizable');
  }

  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || input.name.trim() === '') {
      throw new HttpError(400, 'VALIDATION_ERROR', 'El nombre no puede estar vacío');
    }
  }

  if (input.email !== undefined) {
    if (typeof input.email !== 'string' || !EMAIL_REGEX.test(input.email.trim())) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'El email debe tener formato válido');
    }
  }

  if (input.role !== undefined && !Object.values(ROLES).includes(input.role)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'El rol debe ser USER o ADMIN');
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
        throw new HttpError(404, 'NOT_FOUND', 'Usuario no encontrado');
      }
      return user;
    },

    async create(input) {
      validateCreateInput(input);

      const normalizedEmail = normalizeEmail(input.email);
      const existing = await repository.findByEmail(normalizedEmail);
      if (existing) {
        throw new HttpError(409, 'CONFLICT', 'El email ya está registrado');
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
          throw new HttpError(409, 'CONFLICT', 'El email ya está registrado por otro usuario');
        }
        payload.email = normalizedEmail;
      }

      const updated = await repository.updateById(id, payload);
      if (!updated) {
        throw new HttpError(404, 'NOT_FOUND', 'Usuario no encontrado');
      }
      return updated;
    },

    async deleteById(id) {
      const deleted = await repository.deleteById(id);
      if (!deleted) {
        throw new HttpError(404, 'NOT_FOUND', 'Usuario no encontrado');
      }
      return deleted;
    },
  };
}

const userService = createUserService(userRepository);

export { createUserService, userService };
export default userService;
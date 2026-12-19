import { PRODUCT_STATUS } from '../constants/index.js';
import { HttpError } from '../utils/httpError.js';
import { productRepository } from '../repositories/productRepository.js';

const ALLOWED_CREATE_FIELDS = ['name', 'description', 'price', 'stock'];
const ALLOWED_UPDATE_FIELDS = ['name', 'description', 'price', 'stock'];

function deriveStatus(stock) {
  return stock > 0 ? PRODUCT_STATUS.AVAILABLE : PRODUCT_STATUS.OUT_OF_STOCK;
}

function validateCreateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'El cuerpo de la petición debe ser un objeto');
  }

  const { name, description, price, stock } = input;

  if (name === undefined || name === null || typeof name !== 'string' || name.trim() === '') {
    throw new HttpError(400, 'VALIDATION_ERROR', 'El nombre es requerido y no puede estar vacío');
  }

  if (price === undefined || price === null || typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'El precio debe ser un número finito mayor o igual a 0');
  }

  if (stock === undefined || stock === null || typeof stock !== 'number' || !Number.isInteger(stock) || stock < 0) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'El stock debe ser un entero mayor o igual a 0');
  }

  if (description !== undefined && typeof description !== 'string') {
    throw new HttpError(400, 'VALIDATION_ERROR', 'La descripción debe ser una cadena de texto');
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

  if (input.price !== undefined) {
    if (typeof input.price !== 'number' || !Number.isFinite(input.price) || input.price < 0) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'El precio debe ser un número finito mayor o igual a 0');
    }
  }

  if (input.stock !== undefined) {
    if (typeof input.stock !== 'number' || !Number.isInteger(input.stock) || input.stock < 0) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'El stock debe ser un entero mayor o igual a 0');
    }
  }

  if (input.description !== undefined && typeof input.description !== 'string') {
    throw new HttpError(400, 'VALIDATION_ERROR', 'La descripción debe ser una cadena de texto');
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

function createProductService(repository) {
  return {
    async findAll() {
      return repository.findAll();
    },

    async findById(id) {
      const product = await repository.findById(id);
      if (!product) {
        throw new HttpError(404, 'NOT_FOUND', 'Producto no encontrado');
      }
      return product;
    },

    async create(input) {
      validateCreateInput(input);

      const payload = pickAllowedFields(input, ALLOWED_CREATE_FIELDS);
      payload.name = payload.name.trim();
      payload.description = payload.description?.trim() ?? '';
      payload.status = deriveStatus(payload.stock);

      return repository.create(payload);
    },

    async updateById(id, input) {
      validateUpdateInput(input);

      const payload = pickAllowedFields(input, ALLOWED_UPDATE_FIELDS);

      if (payload.name !== undefined) {
        payload.name = payload.name.trim();
      }
      if (payload.description !== undefined) {
        payload.description = payload.description.trim();
      }
      if (payload.stock !== undefined) {
        payload.status = deriveStatus(payload.stock);
      }

      const updated = await repository.updateById(id, payload);
      if (!updated) {
        throw new HttpError(404, 'NOT_FOUND', 'Producto no encontrado');
      }
      return updated;
    },

    async deleteById(id) {
      const deleted = await repository.deleteById(id);
      if (!deleted) {
        throw new HttpError(404, 'NOT_FOUND', 'Producto no encontrado');
      }
      return deleted;
    },
  };
}

const productService = createProductService(productRepository);

export { createProductService, productService };
export default productService;
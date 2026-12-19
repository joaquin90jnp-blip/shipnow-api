import {
  PRODUCT_STATUS,
  HTTP_STATUS,
  ERROR_CODES,
  ERROR_MESSAGES,
} from '../constants/index.js';
import { HttpError } from '../utils/httpError.js';
import { productRepository } from '../repositories/productRepository.js';

const ALLOWED_CREATE_FIELDS = ['name', 'description', 'price', 'stock'];
const ALLOWED_UPDATE_FIELDS = ['name', 'description', 'price', 'stock'];

function deriveStatus(stock) {
  return stock > 0 ? PRODUCT_STATUS.AVAILABLE : PRODUCT_STATUS.OUT_OF_STOCK;
}

function validationError(message) {
  return new HttpError(HTTP_STATUS.BAD_REQUEST, ERROR_CODES.VALIDATION_ERROR, message);
}

function notFoundError() {
  return new HttpError(HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.PRODUCT_NOT_FOUND);
}

function validateCreateInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw validationError(ERROR_MESSAGES.BODY_MUST_BE_OBJECT);
  }

  const { name, description, price, stock } = input;

  if (name === undefined || name === null || typeof name !== 'string' || name.trim() === '') {
    throw validationError(ERROR_MESSAGES.NAME_REQUIRED);
  }

  if (price === undefined || price === null || typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    throw validationError(ERROR_MESSAGES.PRICE_INVALID);
  }

  if (stock === undefined || stock === null || typeof stock !== 'number' || !Number.isInteger(stock) || stock < 0) {
    throw validationError(ERROR_MESSAGES.STOCK_INVALID);
  }

  if (description !== undefined && typeof description !== 'string') {
    throw validationError(ERROR_MESSAGES.DESCRIPTION_INVALID);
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

  if (input.price !== undefined) {
    if (typeof input.price !== 'number' || !Number.isFinite(input.price) || input.price < 0) {
      throw validationError(ERROR_MESSAGES.PRICE_INVALID);
    }
  }

  if (input.stock !== undefined) {
    if (typeof input.stock !== 'number' || !Number.isInteger(input.stock) || input.stock < 0) {
      throw validationError(ERROR_MESSAGES.STOCK_INVALID);
    }
  }

  if (input.description !== undefined && typeof input.description !== 'string') {
    throw validationError(ERROR_MESSAGES.DESCRIPTION_INVALID);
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
        throw notFoundError();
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

const productService = createProductService(productRepository);

export { createProductService, productService };
export default productService;

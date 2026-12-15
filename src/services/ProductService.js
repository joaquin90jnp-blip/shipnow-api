import { ProductRepository } from '../repositories/ProductRepository.js';
import { PRODUCT_STATUS, HTTP_STATUS, ERROR_MESSAGES } from '../constants/index.js';
import { AppError } from '../errors/AppError.js';
import { isValidObjectId } from '../utils/validation.js';

function assertValidId(id) {
  if (!isValidObjectId(id)) throw new AppError(ERROR_MESSAGES.INVALID_ID, HTTP_STATUS.BAD_REQUEST);
}

function validateProductData(data, isUpdate = false) {
  if (!isUpdate) {
    if (!data.name?.trim()) throw new AppError(ERROR_MESSAGES.NAME_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    if (!data.description?.trim()) throw new AppError(ERROR_MESSAGES.DESCRIPTION_REQUIRED, HTTP_STATUS.BAD_REQUEST);
    if (typeof data.price !== 'number' || data.price < 0) throw new AppError(ERROR_MESSAGES.PRICE_INVALID, HTTP_STATUS.BAD_REQUEST);
    if (typeof data.stock !== 'number' || data.stock < 0) throw new AppError(ERROR_MESSAGES.STOCK_INVALID, HTTP_STATUS.BAD_REQUEST);
  } else {
    if (data.price !== undefined && (typeof data.price !== 'number' || data.price < 0)) {
      throw new AppError(ERROR_MESSAGES.PRICE_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    if (data.stock !== undefined && (typeof data.stock !== 'number' || data.stock < 0)) {
      throw new AppError(ERROR_MESSAGES.STOCK_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
  }
}

function computeStatus(stock) {
  return stock <= 0 ? PRODUCT_STATUS.OUT_OF_STOCK : PRODUCT_STATUS.AVAILABLE;
}

export const ProductService = {
  async getAll(options = {}) {
    const filter = options.includeUnavailable ? {} : { status: PRODUCT_STATUS.AVAILABLE };
    return ProductRepository.findAll(filter);
  },

  async getById(id) {
    assertValidId(id);
    const product = await ProductRepository.findById(id);
    if (!product) throw new AppError(ERROR_MESSAGES.PRODUCT_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    return product;
  },

  async create(data) {
    validateProductData(data);
    const status = computeStatus(data.stock);
    return ProductRepository.create({ ...data, status });
  },

  async update(id, data) {
    assertValidId(id);
    validateProductData(data, true);
    const existing = await ProductRepository.findById(id);
    if (!existing) throw new AppError(ERROR_MESSAGES.PRODUCT_NOT_FOUND, HTTP_STATUS.NOT_FOUND);

    const newStock = data.stock ?? existing.stock;
    const status = computeStatus(newStock);
    return ProductRepository.update(id, { ...data, status });
  },

  async delete(id) {
    assertValidId(id);
    const existing = await ProductRepository.findById(id);
    if (!existing) throw new AppError(ERROR_MESSAGES.PRODUCT_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    return ProductRepository.delete(id);
  },
};
import { ProductRepository } from '../repositories/ProductRepository.js';
import { PRODUCT_STATUS } from '../constants/index.js';

function validateProductData(data, isUpdate = false) {
  if (!isUpdate) {
    if (!data.name?.trim()) throw new Error('Name is required');
    if (!data.description?.trim()) throw new Error('Description is required');
    if (typeof data.price !== 'number' || data.price < 0) throw new Error('Price must be >= 0');
    if (typeof data.stock !== 'number' || data.stock < 0) throw new Error('Stock must be >= 0');
  } else {
    if (data.price !== undefined && (typeof data.price !== 'number' || data.price < 0)) {
      throw new Error('Price must be >= 0');
    }
    if (data.stock !== undefined && (typeof data.stock !== 'number' || data.stock < 0)) {
      throw new Error('Stock must be >= 0');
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
    const product = await ProductRepository.findById(id);
    if (!product) throw new Error('Producto no encontrado');
    return product;
  },

  async create(data) {
    validateProductData(data);
    const status = computeStatus(data.stock);
    return ProductRepository.create({ ...data, status });
  },

  async update(id, data) {
    validateProductData(data, true);
    const existing = await ProductRepository.findById(id);
    if (!existing) throw new Error('Producto no encontrado');

    const newStock = data.stock ?? existing.stock;
    const status = computeStatus(newStock);
    return ProductRepository.update(id, { ...data, status });
  },

  async delete(id) {
    const existing = await ProductRepository.findById(id);
    if (!existing) throw new Error('Producto no encontrado');
    return ProductRepository.delete(id);
  },
};
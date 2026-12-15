import { Product } from '../models/Product.js';

const DEFAULT_PROJECTION = '-__v';

export const ProductRepository = {
  async findAll(filter = {}) {
    return Product.find(filter, DEFAULT_PROJECTION).lean();
  },

  async findById(id) {
    return Product.findById(id, DEFAULT_PROJECTION).lean();
  },

  async create(data) {
    const product = new Product(data);
    return product.save();
  },

  async update(id, data) {
    return Product.findByIdAndUpdate(id, data, { new: true, projection: DEFAULT_PROJECTION }).lean();
  },

  async delete(id) {
    return Product.findByIdAndDelete(id, { projection: DEFAULT_PROJECTION }).lean();
  },
};
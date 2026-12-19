import { Product } from '../models/Product.js';

const PUBLIC_PROJECTION = {
  name: 1,
  description: 1,
  price: 1,
  stock: 1,
  status: 1,
  createdAt: 1,
  updatedAt: 1,
};

function createProductRepository(model) {
  return {
    async findAll() {
      return model.find({}).select(PUBLIC_PROJECTION).sort({ createdAt: -1 }).lean().exec();
    },

    async findById(id) {
      return model.findById(id).select(PUBLIC_PROJECTION).lean().exec();
    },

    async create(data) {
      const document = await model.create(data);
      return document.toObject();
    },

    async updateById(id, data) {
      return model
        .findByIdAndUpdate(id, data, { new: true, runValidators: true })
        .select(PUBLIC_PROJECTION)
        .lean()
        .exec();
    },

    async deleteById(id) {
      return model.findByIdAndDelete(id).select({ _id: 1 }).lean().exec();
    },
  };
}

const productRepository = createProductRepository(Product);

export { createProductRepository, productRepository };
export default productRepository;
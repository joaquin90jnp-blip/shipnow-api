import { User } from '../models/User.js';

const PUBLIC_PROJECTION = {
  name: 1,
  email: 1,
  role: 1,
  createdAt: 1,
  updatedAt: 1,
};

function createUserRepository(model) {
  return {
    async findAll() {
      return model.find({}).select(PUBLIC_PROJECTION).sort({ createdAt: -1 }).lean().exec();
    },

    async findById(id) {
      return model.findById(id).select(PUBLIC_PROJECTION).lean().exec();
    },

    async findByEmail(email) {
      return model.findOne({ email }).select({ _id: 1 }).lean().exec();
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

const userRepository = createUserRepository(User);

export { createUserRepository, userRepository };
export default userRepository;
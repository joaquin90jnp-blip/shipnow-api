import { User } from '../models/User.js';

const DEFAULT_PROJECTION = '-__v -passwordHash';

export const UserRepository = {
  async findAll(filter = {}) {
    return User.find(filter, DEFAULT_PROJECTION).lean();
  },

  async findById(id) {
    return User.findById(id, DEFAULT_PROJECTION).lean();
  },

  async findByEmail(email) {
    return User.findOne({ email }, DEFAULT_PROJECTION).lean();
  },

  async create(data) {
    const user = new User(data);
    await user.save();
    return User.findById(user._id, DEFAULT_PROJECTION).lean();
  },

  async update(id, data) {
    return User.findByIdAndUpdate(id, data, { new: true, projection: DEFAULT_PROJECTION }).lean();
  },

  async delete(id) {
    return User.findByIdAndDelete(id, { projection: DEFAULT_PROJECTION }).lean();
  },
};
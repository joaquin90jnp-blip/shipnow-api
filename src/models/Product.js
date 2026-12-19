import mongoose from 'mongoose';
import { PRODUCT_STATUS } from '../constants/index.js';

const { Schema } = mongoose;

const productSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isFinite,
        message: 'El precio debe ser un número finito',
      },
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Stock debe ser un entero',
      },
    },
    status: {
      type: String,
      enum: Object.values(PRODUCT_STATUS),
      default: PRODUCT_STATUS.OUT_OF_STOCK,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const Product = mongoose.model('Product', productSchema);
import { HTTP_STATUS } from '../constants/index.js';
import { productService } from '../services/productService.js';

export function createProductController(service) {
  async function getAll(req, res, next) {
    try {
      const result = await service.findAll();
      res.status(HTTP_STATUS.OK).json(result);
    } catch (error) {
      next(error);
    }
  }

  async function getById(req, res, next) {
    try {
      const result = await service.findById(req.params.id);
      res.status(HTTP_STATUS.OK).json(result);
    } catch (error) {
      next(error);
    }
  }

  async function create(req, res, next) {
    try {
      const result = await service.create(req.body);
      res.status(HTTP_STATUS.CREATED).json(result);
    } catch (error) {
      next(error);
    }
  }

  async function updateById(req, res, next) {
    try {
      const result = await service.updateById(req.params.id, req.body);
      res.status(HTTP_STATUS.OK).json(result);
    } catch (error) {
      next(error);
    }
  }

  async function deleteById(req, res, next) {
    try {
      await service.deleteById(req.params.id);
      res.status(HTTP_STATUS.NO_CONTENT).send();
    } catch (error) {
      next(error);
    }
  }

  return {
    getAll,
    getById,
    create,
    updateById,
    deleteById,
  };
}

export const productController = createProductController(productService);

export default productController;

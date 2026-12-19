import { productService } from '../services/productService.js';

export function createProductController(service) {
  async function getAll(req, res, next) {
    try {
      const result = await service.findAll();
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async function getById(req, res, next) {
    try {
      const result = await service.findById(req.params.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async function create(req, res, next) {
    try {
      const result = await service.create(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  async function updateById(req, res, next) {
    try {
      const result = await service.updateById(req.params.id, req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  async function deleteById(req, res, next) {
    try {
      await service.deleteById(req.params.id);
      res.status(204).send();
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
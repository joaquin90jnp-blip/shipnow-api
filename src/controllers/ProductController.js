import { HTTP_STATUS } from '../constants/index.js';

function sendError(res, error) {
  const statusCode = error.statusCode ?? HTTP_STATUS.INTERNAL_SERVER_ERROR;
  res.status(statusCode).json({ error: error.message });
}

export class ProductController {
  constructor(productService) {
    this.productService = productService;
  }

  async getAll(req, res) {
    try {
      const includeUnavailable = req.query.includeUnavailable === 'true';
      const products = await this.productService.getAll({ includeUnavailable });
      res.status(HTTP_STATUS.OK).json(products);
    } catch (error) {
      sendError(res, error);
    }
  }

  async getById(req, res) {
    try {
      const product = await this.productService.getById(req.params.id);
      res.status(HTTP_STATUS.OK).json(product);
    } catch (error) {
      sendError(res, error);
    }
  }

  async create(req, res) {
    try {
      const product = await this.productService.create(req.body);
      res.status(HTTP_STATUS.CREATED).json(product);
    } catch (error) {
      sendError(res, error);
    }
  }

  async update(req, res) {
    try {
      const product = await this.productService.update(req.params.id, req.body);
      res.status(HTTP_STATUS.OK).json(product);
    } catch (error) {
      sendError(res, error);
    }
  }

  async delete(req, res) {
    try {
      await this.productService.delete(req.params.id);
      res.status(HTTP_STATUS.NO_CONTENT).send();
    } catch (error) {
      sendError(res, error);
    }
  }
}
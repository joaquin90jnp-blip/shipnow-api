import { Router } from 'express';
import { productController } from '../controllers/productController.js';

export function createProductRouter(controller) {
  const router = Router();

  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.patch('/:id', controller.updateById);
  router.delete('/:id', controller.deleteById);

  return router;
}

export const productRoutes = createProductRouter(productController);

export default productRoutes;
import { Router } from 'express';
import { userController } from '../controllers/userController.js';

export function createUserRouter(controller) {
  const router = Router();

  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.patch('/:id', controller.updateById);
  router.delete('/:id', controller.deleteById);

  return router;
}

export const userRoutes = createUserRouter(userController);

export default userRoutes;
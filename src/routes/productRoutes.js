import { Router } from 'express';
import { ProductController } from '../controllers/ProductController.js';
import { ProductService } from '../services/ProductService.js';

const router = Router();
const controller = new ProductController(ProductService);

router.get('/', controller.getAll.bind(controller));
router.get('/:id', controller.getById.bind(controller));
router.post('/', controller.create.bind(controller));
router.put('/:id', controller.update.bind(controller));
router.delete('/:id', controller.delete.bind(controller));

export { router as productRoutes };
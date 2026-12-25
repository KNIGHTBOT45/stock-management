import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  updateProduct,
} from '../controllers/productController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createProductSchema, updateProductSchema } from '../utils/validators.js';

const router = Router();

router.use(protect);
router.get('/', listProducts);
router.post('/', validate(createProductSchema), createProduct);
router.get('/:id', getProduct);
router.patch('/:id', validate(updateProductSchema), updateProduct);
router.delete('/:id', requireRole('admin'), deleteProduct);

export default router;

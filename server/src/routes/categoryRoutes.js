import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../controllers/categoryController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { categorySchema, updateCategorySchema } from '../utils/validators.js';

const router = Router();

router.use(protect);
router.get('/', listCategories);
router.post('/', validate(categorySchema), createCategory);
router.patch('/:id', validate(updateCategorySchema), updateCategory);
router.delete('/:id', requireRole('admin'), deleteCategory);

export default router;

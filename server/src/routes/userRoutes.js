import { Router } from 'express';
import { listUsers, updateUser } from '../controllers/authController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateUserSchema } from '../utils/validators.js';

const router = Router();

router.use(protect, requireRole('admin'));
router.get('/', listUsers);
router.patch('/:id', validate(updateUserSchema), updateUser);

export default router;

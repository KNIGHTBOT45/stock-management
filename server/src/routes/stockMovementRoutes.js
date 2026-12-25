import { Router } from 'express';
import {
  createStockMovement,
  listStockMovements,
} from '../controllers/stockMovementController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createMovementSchema } from '../utils/validators.js';

const router = Router();

router.use(protect);
router.get('/', listStockMovements);
router.post('/', validate(createMovementSchema), createStockMovement);

export default router;

import { Router } from 'express';
import {
  createSupplier,
  deleteSupplier,
  listSuppliers,
  updateSupplier,
} from '../controllers/supplierController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { supplierSchema, updateSupplierSchema } from '../utils/validators.js';

const router = Router();

router.use(protect);
router.get('/', listSuppliers);
router.post('/', validate(supplierSchema), createSupplier);
router.patch('/:id', validate(updateSupplierSchema), updateSupplier);
router.delete('/:id', requireRole('admin'), deleteSupplier);

export default router;

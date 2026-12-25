import { Supplier } from '../models/Supplier.js';
import { Product } from '../models/Product.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const listSuppliers = asyncHandler(async (req, res) => {
  const search = (req.query.q || '').toString().trim();
  const filter = {};
  if (search) {
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { contactPerson: regex }, { email: regex }];
  }

  const [suppliers, productCounts] = await Promise.all([
    Supplier.find(filter).sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: { supplier: { $ne: null }, status: 'active' } },
      { $group: { _id: '$supplier', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(productCounts.map((c) => [c._id.toString(), c.count]));
  const items = suppliers.map((supplier) => ({
    ...supplier,
    productCount: countMap.get(supplier._id.toString()) || 0,
  }));

  res.json({ items });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.create(req.body);
  res.status(201).json({ supplier });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!supplier) {
    throw new AppError('Supplier not found.', 404);
  }

  res.json({ supplier });
});

export const deleteSupplier = asyncHandler(async (req, res) => {
  const inUseCount = await Product.countDocuments({ supplier: req.params.id });
  if (inUseCount > 0) {
    throw new AppError(
      `Cannot delete supplier while ${inUseCount} product(s) are linked to it. Reassign products first or mark the supplier inactive.`,
      409
    );
  }

  const deleted = await Supplier.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Supplier not found.', 404);
  }

  res.json({ message: 'Supplier deleted.' });
});

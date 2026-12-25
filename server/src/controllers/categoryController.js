import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const listCategories = asyncHandler(async (_req, res) => {
  const [categories, productCounts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$category', count: { $sum: 1 }, totalUnits: { $sum: '$quantity' } } },
    ]),
  ]);

  const countMap = new Map(productCounts.map((c) => [c._id.toString(), c]));

  const items = categories.map((category) => {
    const stats = countMap.get(category._id.toString());
    return {
      ...category,
      productCount: stats?.count || 0,
      totalUnits: stats?.totalUnits || 0,
    };
  });

  res.json({ items });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);
  res.status(201).json({ category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  res.json({ category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const inUseCount = await Product.countDocuments({ category: req.params.id });
  if (inUseCount > 0) {
    throw new AppError(
      `Cannot delete category while ${inUseCount} product(s) are assigned to it.`,
      409
    );
  }

  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Category not found.', 404);
  }

  res.json({ message: 'Category deleted.' });
});

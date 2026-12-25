import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Supplier } from '../models/Supplier.js';
import { StockMovement } from '../models/StockMovement.js';
import { evaluateStockStatus } from '../services/stockService.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
  sku_asc: { sku: 1 },
  qty_asc: { quantity: 1 },
  qty_desc: { quantity: -1 },
  price_asc: { sellingPrice: 1 },
  price_desc: { sellingPrice: -1 },
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function attachStockStatus(product) {
  const obj = product.toObject ? product.toObject() : product;
  return {
    ...obj,
    stockStatus: evaluateStockStatus(obj.quantity, obj.reorderLevel),
  };
}

export const listProducts = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '15', 10) || 15));
  const search = (req.query.q || '').toString().trim();
  const category = (req.query.category || '').toString().trim();
  const supplier = (req.query.supplier || '').toString().trim();
  const status = (req.query.status || 'active').toString().trim();
  const stockLevel = (req.query.stockLevel || '').toString().trim();
  const sortKey = (req.query.sort || 'newest').toString().trim();

  const filter = {};

  if (status === 'active' || status === 'archived') {
    filter.status = status;
  }

  if (category && mongoose.isValidObjectId(category)) {
    filter.category = new mongoose.Types.ObjectId(category);
  }

  if (supplier && mongoose.isValidObjectId(supplier)) {
    filter.supplier = new mongoose.Types.ObjectId(supplier);
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { sku: regex }, { description: regex }];
  }

  if (stockLevel === 'out') {
    filter.quantity = 0;
  } else if (stockLevel === 'low') {
    filter.$and = [
      ...(filter.$and || []),
      { quantity: { $gt: 0 } },
      { $expr: { $lte: ['$quantity', '$reorderLevel'] } },
    ];
  } else if (stockLevel === 'in') {
    filter.$expr = { $gt: ['$quantity', '$reorderLevel'] };
  }

  const sort = SORT_OPTIONS[sortKey] || SORT_OPTIONS.newest;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name')
      .populate('supplier', 'name contactPerson')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    items: items.map(attachStockStatus),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid product identifier.', 400);
  }

  const product = await Product.findById(id)
    .populate('category', 'name description')
    .populate('supplier', 'name contactPerson email phone')
    .lean();

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const movements = await StockMovement.find({ product: id })
    .populate('user', 'name email role')
    .sort({ timestamp: -1 })
    .limit(50)
    .lean();

  res.json({
    product: attachStockStatus(product),
    movements,
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const data = req.body;

  const categoryExists = await Category.exists({ _id: data.category });
  if (!categoryExists) {
    throw new AppError('Selected category does not exist.', 400);
  }

  if (data.supplier) {
    const supplierExists = await Supplier.exists({ _id: data.supplier });
    if (!supplierExists) {
      throw new AppError('Selected supplier does not exist.', 400);
    }
  }

  const product = await Product.create(data);

  // If product starts with opening stock, record an auditable initial movement
  if (product.quantity > 0) {
    await StockMovement.create({
      product: product._id,
      movementType: 'in',
      quantity: product.quantity,
      quantityChange: product.quantity,
      previousQuantity: 0,
      resultingQuantity: product.quantity,
      reason: 'Opening stock balance',
      reference: 'INIT',
      user: req.user._id,
    });
  }

  const populated = await Product.findById(product._id)
    .populate('category', 'name')
    .populate('supplier', 'name contactPerson')
    .lean();

  res.status(201).json({ product: attachStockStatus(populated) });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid product identifier.', 400);
  }

  const data = req.body;

  if (data.category) {
    const categoryExists = await Category.exists({ _id: data.category });
    if (!categoryExists) {
      throw new AppError('Selected category does not exist.', 400);
    }
  }

  if (data.supplier) {
    const supplierExists = await Supplier.exists({ _id: data.supplier });
    if (!supplierExists) {
      throw new AppError('Selected supplier does not exist.', 400);
    }
  }

  const product = await Product.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  })
    .populate('category', 'name')
    .populate('supplier', 'name contactPerson')
    .lean();

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  res.json({ product: attachStockStatus(product) });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid product identifier.', 400);
  }

  const permanent = req.query.permanent === 'true';

  if (permanent) {
    const movementCount = await StockMovement.countDocuments({ product: id });
    if (movementCount > 0) {
      throw new AppError(
        'Cannot permanently delete a product with movement history. Archive it instead to preserve the audit trail.',
        409
      );
    }
    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      throw new AppError('Product not found.', 404);
    }
    return res.json({ message: 'Product permanently deleted.' });
  }

  const archived = await Product.findByIdAndUpdate(
    id,
    { status: 'archived' },
    { new: true }
  ).lean();

  if (!archived) {
    throw new AppError('Product not found.', 404);
  }

  return res.json({
    message: 'Product archived.',
    product: attachStockStatus(archived),
  });
});

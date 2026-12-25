import mongoose from 'mongoose';
import { StockMovement, MOVEMENT_TYPES } from '../models/StockMovement.js';
import { recordStockMovement } from '../services/stockService.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const createStockMovement = asyncHandler(async (req, res) => {
  const { productId, movementType, quantity, direction, reason, reference } = req.body;

  const result = await recordStockMovement({
    productId,
    movementType,
    quantity,
    direction,
    reason,
    reference,
    userId: req.user._id,
  });

  const populatedMovement = await StockMovement.findById(result.movement._id)
    .populate('product', 'sku name unit')
    .populate('user', 'name email role')
    .lean();

  res.status(201).json({
    movement: populatedMovement,
    product: result.product,
    warning: result.warning,
  });
});

export const listStockMovements = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '25', 10) || 25));
  const product = (req.query.product || '').toString().trim();
  const movementType = (req.query.movementType || '').toString().trim();
  const startDate = (req.query.startDate || '').toString().trim();
  const endDate = (req.query.endDate || '').toString().trim();

  const filter = {};

  if (product) {
    if (!mongoose.isValidObjectId(product)) {
      throw new AppError('Invalid product identifier.', 400);
    }
    filter.product = new mongoose.Types.ObjectId(product);
  }

  if (movementType && MOVEMENT_TYPES.includes(movementType)) {
    filter.movementType = movementType;
  }

  if (startDate || endDate) {
    filter.timestamp = {};
    if (startDate) {
      const start = new Date(startDate);
      if (!Number.isNaN(start.getTime())) {
        filter.timestamp.$gte = start;
      }
    }
    if (endDate) {
      const end = new Date(endDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        filter.timestamp.$lte = end;
      }
    }
    if (Object.keys(filter.timestamp).length === 0) {
      delete filter.timestamp;
    }
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    StockMovement.find(filter)
      .populate('product', 'sku name unit reorderLevel quantity')
      .populate('user', 'name email role')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StockMovement.countDocuments(filter),
  ]);

  res.json({
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

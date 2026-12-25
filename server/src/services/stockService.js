import { Product } from '../models/Product.js';
import { StockMovement } from '../models/StockMovement.js';
import { AppError } from '../utils/errors.js';

/**
 * Pure helper that computes the signed stock quantity delta from a movement request.
 */
export function computeQuantityDelta(movementType, quantity, direction) {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new AppError('Movement quantity must be a positive whole number.', 400);
  }

  switch (movementType) {
    case 'in':
    case 'return':
      return quantity;
    case 'out':
    case 'damaged':
    case 'transfer':
      return -quantity;
    case 'adjustment':
      if (direction === 'decrease') {
        return -quantity;
      }
      return quantity;
    default:
      throw new AppError(`Unsupported movement type: ${movementType}`, 400);
  }
}

/**
 * Pure helper evaluating reorder and out-of-stock status.
 */
export function evaluateStockStatus(quantity, reorderLevel) {
  if (quantity <= 0) {
    return 'out';
  }
  if (quantity <= reorderLevel) {
    return 'low';
  }
  return 'in';
}

/**
 * Atomically updates a product's stock level and records an auditable movement entry.
 * Uses conditional MongoDB updates so stock cannot become negative even under concurrency.
 * Compensates automatically if inserting the movement log fails.
 */
export async function recordStockMovement({
  productId,
  movementType,
  quantity,
  direction,
  reason = '',
  reference = '',
  userId,
  ProductModel = Product,
  StockMovementModel = StockMovement,
}) {
  const quantityChange = computeQuantityDelta(movementType, quantity, direction);

  const filter = {
    _id: productId,
    status: 'active',
  };

  if (quantityChange < 0) {
    filter.quantity = { $gte: Math.abs(quantityChange) };
  }

  const previousProduct = await ProductModel.findOneAndUpdate(
    filter,
    { $inc: { quantity: quantityChange } },
    { new: false, runValidators: true }
  );

  if (!previousProduct) {
    const existing = await ProductModel.findById(productId);
    if (!existing) {
      throw new AppError('Product not found.', 404);
    }
    if (existing.status === 'archived') {
      throw new AppError('Cannot record stock movements for an archived product.', 409);
    }
    throw new AppError(
      `Insufficient stock. Available quantity is ${existing.quantity} ${existing.unit || 'units'}, cannot deduct ${Math.abs(quantityChange)}.`,
      409
    );
  }

  const previousQuantity = previousProduct.quantity;
  const resultingQuantity = previousQuantity + quantityChange;

  let movement;
  try {
    movement = await StockMovementModel.create({
      product: previousProduct._id,
      movementType,
      quantity,
      quantityChange,
      previousQuantity,
      resultingQuantity,
      reason,
      reference,
      user: userId,
    });
  } catch (err) {
    // Compensating atomic rollback if audit record creation fails
    await ProductModel.updateOne(
      { _id: previousProduct._id },
      { $inc: { quantity: -quantityChange } }
    );
    throw err;
  }

  const stockStatus = evaluateStockStatus(resultingQuantity, previousProduct.reorderLevel);

  return {
    movement,
    product: {
      _id: previousProduct._id,
      sku: previousProduct.sku,
      name: previousProduct.name,
      unit: previousProduct.unit,
      reorderLevel: previousProduct.reorderLevel,
      previousQuantity,
      quantity: resultingQuantity,
      stockStatus,
    },
    warning:
      stockStatus === 'out'
        ? `${previousProduct.name} (${previousProduct.sku}) is now out of stock.`
        : stockStatus === 'low'
          ? `${previousProduct.name} (${previousProduct.sku}) has reached or fallen below its reorder level (${previousProduct.reorderLevel}).`
          : null,
  };
}

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeQuantityDelta,
  evaluateStockStatus,
  recordStockMovement,
} from '../src/services/stockService.js';
import {
  createMovementSchema,
  createProductSchema,
  registerSchema,
} from '../src/utils/validators.js';

describe('computeQuantityDelta', () => {
  it('returns positive deltas for stock in and return', () => {
    assert.equal(computeQuantityDelta('in', 15), 15);
    assert.equal(computeQuantityDelta('return', 3), 3);
  });

  it('returns negative deltas for out, damaged, and transfer', () => {
    assert.equal(computeQuantityDelta('out', 7), -7);
    assert.equal(computeQuantityDelta('damaged', 2), -2);
    assert.equal(computeQuantityDelta('transfer', 5), -5);
  });

  it('supports both directions for adjustments', () => {
    assert.equal(computeQuantityDelta('adjustment', 4, 'increase'), 4);
    assert.equal(computeQuantityDelta('adjustment', 4, 'decrease'), -4);
    assert.equal(computeQuantityDelta('adjustment', 4), 4);
  });

  it('rejects non-positive or non-integer quantities', () => {
    assert.throws(() => computeQuantityDelta('in', 0));
    assert.throws(() => computeQuantityDelta('out', -5));
    assert.throws(() => computeQuantityDelta('in', 1.5));
  });
});

describe('evaluateStockStatus', () => {
  it('classifies out-of-stock, low-stock, and in-stock accurately', () => {
    assert.equal(evaluateStockStatus(0, 10), 'out');
    assert.equal(evaluateStockStatus(10, 10), 'low');
    assert.equal(evaluateStockStatus(4, 10), 'low');
    assert.equal(evaluateStockStatus(11, 10), 'in');
  });
});

describe('recordStockMovement atomic guard and rollback', () => {
  it('atomically decreases quantity and emits a low-stock warning', async () => {
    let capturedFilter;
    let capturedUpdate;
    let createdEntry;

    const fakeProductModel = {
      async findOneAndUpdate(filter, update) {
        capturedFilter = filter;
        capturedUpdate = update;
        return {
          _id: 'prod-1',
          sku: 'SKU-1',
          name: 'Thermal Printer',
          unit: 'pcs',
          quantity: 12,
          reorderLevel: 10,
          status: 'active',
        };
      },
    };

    const fakeMovementModel = {
      async create(doc) {
        createdEntry = doc;
        return { _id: 'mov-1', ...doc };
      },
    };

    const result = await recordStockMovement({
      productId: 'prod-1',
      movementType: 'out',
      quantity: 4,
      reason: 'Order fulfillment',
      reference: 'SO-100',
      userId: 'user-1',
      ProductModel: fakeProductModel,
      StockMovementModel: fakeMovementModel,
    });

    assert.deepEqual(capturedFilter.quantity, { $gte: 4 });
    assert.deepEqual(capturedUpdate, { $inc: { quantity: -4 } });
    assert.equal(createdEntry.previousQuantity, 12);
    assert.equal(createdEntry.resultingQuantity, 8);
    assert.equal(createdEntry.quantityChange, -4);
    assert.equal(result.product.stockStatus, 'low');
    assert.match(result.warning, /reorder level/i);
  });

  it('rejects deductions when available stock is insufficient', async () => {
    const fakeProductModel = {
      async findOneAndUpdate() {
        return null;
      },
      async findById() {
        return { _id: 'prod-1', status: 'active', quantity: 2, unit: 'pcs' };
      },
    };

    await assert.rejects(
      () =>
        recordStockMovement({
          productId: 'prod-1',
          movementType: 'out',
          quantity: 5,
          userId: 'user-1',
          ProductModel: fakeProductModel,
          StockMovementModel: { create: async () => {} },
        }),
      (err) => err.statusCode === 409 && /Insufficient stock/i.test(err.message)
    );
  });

  it('compensates product quantity if audit movement creation fails', async () => {
    let rollbackFilter;
    let rollbackUpdate;

    const fakeProductModel = {
      async findOneAndUpdate() {
        return {
          _id: 'prod-1',
          sku: 'SKU-1',
          name: 'Box',
          quantity: 20,
          reorderLevel: 5,
          status: 'active',
        };
      },
      async updateOne(filter, update) {
        rollbackFilter = filter;
        rollbackUpdate = update;
      },
    };

    const fakeMovementModel = {
      async create() {
        throw new Error('simulated db write failure');
      },
    };

    await assert.rejects(() =>
      recordStockMovement({
        productId: 'prod-1',
        movementType: 'out',
        quantity: 6,
        userId: 'user-1',
        ProductModel: fakeProductModel,
        StockMovementModel: fakeMovementModel,
      })
    );

    assert.deepEqual(rollbackFilter, { _id: 'prod-1' });
    assert.deepEqual(rollbackUpdate, { $inc: { quantity: 6 } });
  });
});

describe('Zod request validators', () => {
  it('normalizes SKU and validates numeric product fields', () => {
    const parsed = createProductSchema.parse({
      sku: '  el-100  ',
      name: 'Barcode Scanner',
      category: '507f1f77bcf86cd799439011',
      costPrice: '45.5',
      sellingPrice: '89.99',
      quantity: '10',
      reorderLevel: '5',
    });

    assert.equal(parsed.sku, 'EL-100');
    assert.equal(parsed.costPrice, 45.5);
    assert.equal(parsed.quantity, 10);
  });

  it('rejects negative prices and weak passwords', () => {
    const badProduct = createProductSchema.safeParse({
      sku: 'SKU-2',
      name: 'Item',
      category: '507f1f77bcf86cd799439011',
      costPrice: -10,
      sellingPrice: 20,
    });
    assert.equal(badProduct.success, false);

    const badReg = registerSchema.safeParse({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'short',
    });
    assert.equal(badReg.success, false);
  });

  it('rejects zero quantity stock movements', () => {
    const badMove = createMovementSchema.safeParse({
      productId: '507f1f77bcf86cd799439011',
      movementType: 'in',
      quantity: 0,
    });
    assert.equal(badMove.success, false);
  });
});

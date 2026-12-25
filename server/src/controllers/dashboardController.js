import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Supplier } from '../models/Supplier.js';
import { StockMovement } from '../models/StockMovement.js';
import { evaluateStockStatus } from '../services/stockService.js';
import { asyncHandler } from '../utils/errors.js';

export const getDashboardSummary = asyncHandler(async (_req, res) => {
  const days = 14;
  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

  const [
    kpisAgg,
    categoryBreakdown,
    lowStockItemsRaw,
    recentMovements,
    trendAgg,
    categoryCount,
    supplierCount,
  ] = await Promise.all([
    Product.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalUnits: { $sum: '$quantity' },
          inventoryCostValue: { $sum: { $multiply: ['$quantity', '$costPrice'] } },
          inventoryRetailValue: { $sum: { $multiply: ['$quantity', '$sellingPrice'] } },
          outOfStockCount: {
            $sum: { $cond: [{ $lte: ['$quantity', 0] }, 1, 0] },
          },
          lowStockCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: ['$quantity', 0] },
                    { $lte: ['$quantity', '$reorderLevel'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
    Product.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: '$category',
          units: { $sum: '$quantity' },
          products: { $sum: 1 },
          value: { $sum: { $multiply: ['$quantity', '$costPrice'] } },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          categoryId: '$_id',
          name: { $ifNull: ['$category.name', 'Uncategorized'] },
          units: 1,
          products: 1,
          value: { $round: ['$value', 2] },
        },
      },
      { $sort: { units: -1 } },
      { $limit: 8 },
    ]),
    Product.find({
      status: 'active',
      $expr: { $lte: ['$quantity', '$reorderLevel'] },
    })
      .populate('category', 'name')
      .populate('supplier', 'name')
      .sort({ quantity: 1 })
      .limit(8)
      .lean(),
    StockMovement.find()
      .populate('product', 'sku name unit')
      .populate('user', 'name role')
      .sort({ timestamp: -1 })
      .limit(8)
      .lean(),
    StockMovement.aggregate([
      { $match: { timestamp: { $gte: startDate } } },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp', timezone: 'UTC' } },
          },
          stockIn: {
            $sum: {
              $cond: [{ $gt: ['$quantityChange', 0] }, '$quantityChange', 0],
            },
          },
          stockOut: {
            $sum: {
              $cond: [{ $lt: ['$quantityChange', 0] }, { $abs: '$quantityChange' }, 0],
            },
          },
          movements: { $sum: 1 },
        },
      },
      { $sort: { '_id.day': 1 } },
    ]),
    Category.estimatedDocumentCount(),
    Supplier.countDocuments({ isActive: true }),
  ]);

  const kpis = kpisAgg[0] || {
    totalProducts: 0,
    totalUnits: 0,
    inventoryCostValue: 0,
    inventoryRetailValue: 0,
    outOfStockCount: 0,
    lowStockCount: 0,
  };

  // Fill missing days so the 14-day chart series is always contiguous
  const trendMap = new Map(trendAgg.map((entry) => [entry._id.day, entry]));
  const movementTrend = [];
  for (let i = 0; i < days; i += 1) {
    const date = new Date(startDate);
    date.setUTCDate(startDate.getUTCDate() + i);
    const key = date.toISOString().slice(0, 10);
    const row = trendMap.get(key);
    movementTrend.push({
      date: key,
      label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      stockIn: row?.stockIn || 0,
      stockOut: row?.stockOut || 0,
      movements: row?.movements || 0,
    });
  }

  res.json({
    metrics: {
      totalProducts: kpis.totalProducts,
      totalUnits: kpis.totalUnits,
      inventoryCostValue: Number(kpis.inventoryCostValue.toFixed(2)),
      inventoryRetailValue: Number(kpis.inventoryRetailValue.toFixed(2)),
      lowStockCount: kpis.lowStockCount,
      outOfStockCount: kpis.outOfStockCount,
      categoryCount,
      supplierCount,
    },
    categoryBreakdown,
    movementTrend,
    lowStockItems: lowStockItemsRaw.map((item) => ({
      ...item,
      stockStatus: evaluateStockStatus(item.quantity, item.reorderLevel),
    })),
    recentMovements,
  });
});

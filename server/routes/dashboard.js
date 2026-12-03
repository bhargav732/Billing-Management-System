import { Router } from 'express';
import Invoice from '../models/Invoice.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';

const router = Router();
router.use(protect);

const sumSales = async (match) => {
  const [r] = await Invoice.aggregate([
    { $match: { status: { $ne: 'cancelled' }, ...match } },
    { $group: { _id: null, total: { $sum: '$grandTotal' }, count: { $sum: 1 } } },
  ]);
  return { total: r?.total || 0, count: r?.count || 0 };
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sevenDaysAgo = new Date(startOfDay);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const [today, month, outstandingAgg, productCount, customerCount, lowStock, dailyRaw, topProducts, recent] = await Promise.all([
      sumSales({ date: { $gte: startOfDay } }),
      sumSales({ date: { $gte: startOfMonth } }),
      Invoice.aggregate([
        { $match: { status: { $in: ['unpaid', 'partial'] } } },
        { $group: { _id: null, total: { $sum: '$balance' }, count: { $sum: 1 } } },
      ]),
      Product.countDocuments(),
      Customer.countDocuments(),
      Product.find({ $expr: { $lte: ['$stock', '$lowStockLevel'] } }).sort('stock').limit(6),
      Invoice.aggregate([
        { $match: { status: { $ne: 'cancelled' }, date: { $gte: sevenDaysAgo } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } }, total: { $sum: '$grandTotal' } } },
      ]),
      Invoice.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $unwind: '$items' },
        { $group: { _id: '$items.name', qty: { $sum: '$items.qty' }, revenue: { $sum: '$items.amount' } } },
        { $sort: { revenue: -1 } },
        { $limit: 5 },
      ]),
      Invoice.find().sort('-createdAt').limit(5).select('-items'),
    ]);

    // Fill missing days with 0 so the chart always shows 7 bars
    const map = Object.fromEntries(dailyRaw.map((d) => [d._id, d.total]));
    const daily = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      daily.push({ date: key, label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), total: map[key] || 0 });
    }

    res.json({
      today,
      month,
      outstanding: { total: outstandingAgg[0]?.total || 0, count: outstandingAgg[0]?.count || 0 },
      productCount,
      customerCount,
      lowStock,
      daily,
      topProducts,
      recent,
    });
  })
);

export default router;

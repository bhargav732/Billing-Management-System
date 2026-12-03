import { Router } from 'express';
import Invoice from '../models/Invoice.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import Counter from '../models/Counter.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { asyncHandler, httpError } from '../middleware/error.js';
import { calculateTotals, paymentStatus, r2 } from '../utils/calc.js';

const router = Router();
router.use(protect);

const escapeRx = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ---------- List with search, status filter, date range and pagination ---------- */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { q, status, from, to } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const filter = {};
    if (status) filter.status = status;
    if (q) {
      const rx = new RegExp(escapeRx(q), 'i');
      filter.$or = [{ invoiceNo: rx }, { 'customerInfo.name': rx }, { 'customerInfo.phone': rx }];
    }
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(new Date(to).setHours(23, 59, 59, 999));
    }
    const total = await Invoice.countDocuments(filter);
    const invoices = await Invoice.find(filter)
      .sort('-date -createdAt')
      .skip((page - 1) * limit)
      .limit(limit)
      .select('-items');
    res.json({ invoices, page, pages: Math.max(Math.ceil(total / limit), 1), total });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const inv = await Invoice.findById(req.params.id).populate('createdBy', 'name');
    if (!inv) throw httpError(404, 'Invoice not found');
    res.json(inv);
  })
);

/* ---------- Create invoice ---------- */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { customer, items, discountPct = 0, amountPaid = 0, paymentMethod = 'cash', notes, date } = req.body;
    if (!Array.isArray(items) || items.length === 0) throw httpError(400, 'Add at least one item');

    // Merge duplicate product rows
    const wanted = new Map();
    for (const it of items) {
      const qty = Number(it.qty);
      if (!it.product || !Number.isInteger(qty) || qty < 1) throw httpError(400, 'Each item needs a product and a whole quantity of 1 or more');
      wanted.set(String(it.product), (wanted.get(String(it.product)) || 0) + qty);
    }

    // Prices and GST are always read from the database, never trusted from the client
    const products = await Product.find({ _id: { $in: [...wanted.keys()] } });
    if (products.length !== wanted.size) throw httpError(400, 'One or more products no longer exist');

    const lineItems = products.map((p) => ({
      product: p._id,
      name: p.name,
      sku: p.sku,
      qty: wanted.get(String(p._id)),
      price: p.price,
      gstRate: p.gstRate,
    }));

    const totals = calculateTotals(lineItems, discountPct);
    const paid = r2(Math.max(Number(amountPaid) || 0, 0));
    if (paid > totals.grandTotal) throw httpError(400, 'Amount paid cannot exceed the invoice total');

    // Reserve stock atomically; roll back if any product is short
    const reserved = [];
    try {
      for (const l of lineItems) {
        const upd = await Product.updateOne({ _id: l.product, stock: { $gte: l.qty } }, { $inc: { stock: -l.qty } });
        if (upd.modifiedCount !== 1) throw httpError(400, `Insufficient stock for "${l.name}"`);
        reserved.push(l);
      }

      let customerDoc = null;
      if (customer) {
        customerDoc = await Customer.findById(customer);
        if (!customerDoc) throw httpError(400, 'Selected customer not found');
      }

      const { seq } = await Counter.findOneAndUpdate({ _id: 'invoice' }, { $inc: { seq: 1 } }, { new: true, upsert: true });
      const invoice = await Invoice.create({
        invoiceNo: `INV-${String(seq).padStart(5, '0')}`,
        date: date ? new Date(date) : new Date(),
        customer: customerDoc?._id,
        customerInfo: customerDoc
          ? { name: customerDoc.name, phone: customerDoc.phone, address: customerDoc.address, gstin: customerDoc.gstin }
          : { name: 'Walk-in Customer' },
        items: totals.lines,
        subtotal: totals.subtotal,
        discountPct: totals.discountPct,
        discountAmt: totals.discountAmt,
        taxableTotal: totals.taxableTotal,
        cgst: totals.cgst,
        sgst: totals.sgst,
        totalTax: totals.totalTax,
        grandTotal: totals.grandTotal,
        payments: paid > 0 ? [{ amount: paid, method: paymentMethod }] : [],
        amountPaid: paid,
        balance: r2(totals.grandTotal - paid),
        status: paymentStatus(totals.grandTotal, paid),
        notes,
        createdBy: req.user._id,
      });
      res.status(201).json(invoice);
    } catch (err) {
      // compensating action: put reserved stock back
      await Promise.all(reserved.map((l) => Product.updateOne({ _id: l.product }, { $inc: { stock: l.qty } })));
      throw err;
    }
  })
);

/* ---------- Record a payment against an invoice ---------- */
router.post(
  '/:id/payments',
  asyncHandler(async (req, res) => {
    const inv = await Invoice.findById(req.params.id);
    if (!inv) throw httpError(404, 'Invoice not found');
    if (inv.status === 'cancelled') throw httpError(400, 'Cannot add payment to a cancelled invoice');
    const amount = r2(Number(req.body.amount));
    if (!(amount > 0)) throw httpError(400, 'Enter a valid amount');
    if (amount > inv.balance + 0.001) throw httpError(400, `Amount exceeds balance due (${inv.balance})`);

    inv.payments.push({ amount, method: req.body.method || 'cash' });
    inv.amountPaid = r2(inv.amountPaid + amount);
    inv.balance = r2(inv.grandTotal - inv.amountPaid);
    inv.status = paymentStatus(inv.grandTotal, inv.amountPaid);
    await inv.save();
    res.json(inv);
  })
);

/* ---------- Cancel invoice (admin) and restore stock ---------- */
router.patch(
  '/:id/cancel',
  adminOnly,
  asyncHandler(async (req, res) => {
    const inv = await Invoice.findById(req.params.id);
    if (!inv) throw httpError(404, 'Invoice not found');
    if (inv.status === 'cancelled') throw httpError(400, 'Invoice is already cancelled');
    await Promise.all(inv.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));
    inv.status = 'cancelled';
    inv.balance = 0;
    await inv.save();
    res.json(inv);
  })
);

export default router;

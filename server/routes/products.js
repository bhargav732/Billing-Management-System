import { Router } from 'express';
import Product from '../models/Product.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { asyncHandler, httpError } from '../middleware/error.js';

const router = Router();
router.use(protect);

const escapeRx = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { q } = req.query;
    const rx = q ? new RegExp(escapeRx(q), 'i') : null;
    const filter = rx ? { $or: [{ name: rx }, { sku: rx }, { category: rx }] } : {};
    res.json(await Product.find(filter).sort('name'));
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const p = await Product.findById(req.params.id);
    if (!p) throw httpError(404, 'Product not found');
    res.json(p);
  })
);

router.post('/', adminOnly, asyncHandler(async (req, res) => res.status(201).json(await Product.create(req.body))));

router.put(
  '/:id',
  adminOnly,
  asyncHandler(async (req, res) => {
    const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!p) throw httpError(404, 'Product not found');
    res.json(p);
  })
);

router.delete(
  '/:id',
  adminOnly,
  asyncHandler(async (req, res) => {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: 'Product deleted' });
  })
);

export default router;

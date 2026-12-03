import { Router } from 'express';
import Customer from '../models/Customer.js';
import Invoice from '../models/Invoice.js';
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
    res.json(await Customer.find(rx ? { $or: [{ name: rx }, { phone: rx }] } : {}).sort('name'));
  })
);

router.post('/', asyncHandler(async (req, res) => res.status(201).json(await Customer.create(req.body))));

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const c = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!c) throw httpError(404, 'Customer not found');
    res.json(c);
  })
);

router.delete(
  '/:id',
  adminOnly,
  asyncHandler(async (req, res) => {
    const used = await Invoice.countDocuments({ customer: req.params.id });
    if (used) throw httpError(400, `Cannot delete: customer has ${used} invoice(s)`);
    await Customer.findByIdAndDelete(req.params.id);
    res.json({ message: 'Customer deleted' });
  })
);

export default router;

import { Router } from 'express';
import User from '../models/User.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { asyncHandler, httpError } from '../middleware/error.js';

const router = Router();
router.use(protect, adminOnly);

router.get('/', asyncHandler(async (req, res) => res.json(await User.find().sort('-createdAt'))));

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, email, password, role } = req.body;
    const user = await User.create({ name, email, password, role });
    res.status(201).json({ _id: user._id, name: user.name, email: user.email, role: user.role, active: user.active });
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) throw httpError(404, 'User not found');
    const { name, email, role, active, password } = req.body;
    const isSelf = String(user._id) === String(req.user._id);
    if (isSelf && (active === false || active === 'false' || (role && role !== 'admin'))) {
      throw httpError(400, 'You cannot disable or demote your own account');
    }
    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email;
    if (role !== undefined) user.role = role;
    if (active !== undefined) user.active = active === true || active === 'true';
    if (password) user.password = password;
    await user.save();
    res.json({ _id: user._id, name: user.name, email: user.email, role: user.role, active: user.active });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    if (req.params.id === String(req.user._id)) throw httpError(400, 'You cannot delete your own account');
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  })
);

export default router;

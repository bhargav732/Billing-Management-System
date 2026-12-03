import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Customer name is required'], trim: true },
    phone: { type: String, required: [true, 'Phone is required'], trim: true },
    email: { type: String, lowercase: true, trim: true },
    address: { type: String, trim: true },
    gstin: { type: String, uppercase: true, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Customer', customerSchema);

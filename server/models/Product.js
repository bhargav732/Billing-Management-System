import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true },
    sku: { type: String, required: [true, 'SKU is required'], unique: true, uppercase: true, trim: true },
    category: { type: String, default: 'General', trim: true },
    unit: { type: String, default: 'pcs' },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    gstRate: { type: Number, enum: [0, 5, 12, 18, 28], default: 18 },
    stock: { type: Number, default: 0, min: [0, 'Stock cannot be negative'] },
    lowStockLevel: { type: Number, default: 5 },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);

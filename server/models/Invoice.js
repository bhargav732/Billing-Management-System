import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: String,
    sku: String,
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true }, // unit price excluding GST
    gstRate: { type: Number, default: 0 },
    taxable: Number, // line amount after discount
    tax: Number, // GST on this line
    amount: Number, // taxable + tax
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0.01 },
    method: { type: String, enum: ['cash', 'upi', 'card', 'bank'], default: 'cash' },
    date: { type: Date, default: Date.now },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNo: { type: String, unique: true, required: true },
    date: { type: Date, default: Date.now },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
    customerInfo: {
      name: { type: String, default: 'Walk-in Customer' },
      phone: String,
      address: String,
      gstin: String,
    },
    items: { type: [itemSchema], validate: [(v) => v.length > 0, 'At least one item is required'] },
    subtotal: Number,
    discountPct: { type: Number, default: 0, min: 0, max: 100 },
    discountAmt: { type: Number, default: 0 },
    taxableTotal: Number,
    cgst: Number,
    sgst: Number,
    totalTax: Number,
    grandTotal: Number,
    payments: [paymentSchema],
    amountPaid: { type: Number, default: 0 },
    balance: { type: Number, default: 0 },
    status: { type: String, enum: ['paid', 'partial', 'unpaid', 'cancelled'], default: 'unpaid' },
    notes: String,
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

invoiceSchema.index({ date: -1 });
invoiceSchema.index({ status: 1 });

export default mongoose.model('Invoice', invoiceSchema);

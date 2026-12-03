// Usage: npm run seed   (WARNING: wipes all collections and inserts demo data)
import 'dotenv/config';
import mongoose from 'mongoose';
import User from './models/User.js';
import Product from './models/Product.js';
import Customer from './models/Customer.js';
import Invoice from './models/Invoice.js';
import Counter from './models/Counter.js';
import { calculateTotals, paymentStatus, r2 } from './utils/calc.js';

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User, Product, Customer, Invoice, Counter].map((m) => m.deleteMany({})));

const admin = await User.create({ name: 'Admin', email: 'admin@billing.com', password: 'Admin@123', role: 'admin' });
await User.create({ name: 'Counter Staff', email: 'staff@billing.com', password: 'Staff@123', role: 'staff' });

const products = await Product.insertMany([
  { name: 'Wireless Mouse', sku: 'ELE-001', category: 'Electronics', price: 499, gstRate: 18, stock: 40 },
  { name: 'USB-C Cable 1m', sku: 'ELE-002', category: 'Electronics', price: 199, gstRate: 18, stock: 100 },
  { name: 'Mechanical Keyboard', sku: 'ELE-003', category: 'Electronics', price: 2499, gstRate: 18, stock: 15 },
  { name: 'A4 Notebook (200 pg)', sku: 'STA-001', category: 'Stationery', price: 60, gstRate: 12, stock: 200 },
  { name: 'Gel Pen (Blue)', sku: 'STA-002', category: 'Stationery', price: 10, gstRate: 12, stock: 500 },
  { name: 'Basmati Rice 5kg', sku: 'GRO-001', category: 'Grocery', price: 520, gstRate: 5, stock: 60, unit: 'bag' },
  { name: 'Sunflower Oil 1L', sku: 'GRO-002', category: 'Grocery', price: 145, gstRate: 5, stock: 80, unit: 'btl' },
  { name: 'Notebook Bag', sku: 'ACC-001', category: 'Accessories', price: 899, gstRate: 12, stock: 4, lowStockLevel: 5 },
  { name: 'LED Bulb 9W', sku: 'ELE-004', category: 'Electronics', price: 85, gstRate: 12, stock: 3, lowStockLevel: 10 },
  { name: 'Hand Sanitizer 500ml', sku: 'HLT-001', category: 'Health', price: 180, gstRate: 18, stock: 50 },
]);

const customers = await Customer.insertMany([
  { name: 'Rahul Sharma', phone: '9876543210', email: 'rahul@example.com', address: '12 MG Road, Ahmedabad' },
  { name: 'Priya Patel', phone: '9898989898', address: '45 CG Road, Ahmedabad' },
  { name: 'Shree Traders', phone: '9123456780', address: 'Ring Road, Surat', gstin: '24ABCDE1234F1Z5' },
  { name: 'Amit Verma', phone: '9811122233', email: 'amit@example.com', address: 'Navrangpura, Ahmedabad' },
]);

// Demo invoices spread over the last 10 days (stock is not touched for seed data)
for (let i = 1; i <= 14; i++) {
  const picks = [...products].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 3));
  const lines = picks.map((p) => ({ product: p._id, name: p.name, sku: p.sku, qty: 1 + Math.floor(Math.random() * 4), price: p.price, gstRate: p.gstRate }));
  const t = calculateTotals(lines, Math.random() > 0.7 ? 5 : 0);
  const paid = [t.grandTotal, t.grandTotal, r2(t.grandTotal / 2), 0][Math.floor(Math.random() * 4)];
  const c = Math.random() > 0.3 ? customers[Math.floor(Math.random() * customers.length)] : null;
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(Math.random() * 10));
  await Counter.findOneAndUpdate({ _id: 'invoice' }, { $inc: { seq: 1 } }, { upsert: true });
  const { seq } = await Counter.findById('invoice');
  await Invoice.create({
    invoiceNo: `INV-${String(seq).padStart(5, '0')}`,
    date,
    customer: c?._id,
    customerInfo: c ? { name: c.name, phone: c.phone, address: c.address, gstin: c.gstin } : { name: 'Walk-in Customer' },
    items: t.lines,
    subtotal: t.subtotal, discountPct: t.discountPct, discountAmt: t.discountAmt, taxableTotal: t.taxableTotal,
    cgst: t.cgst, sgst: t.sgst, totalTax: t.totalTax, grandTotal: t.grandTotal,
    payments: paid > 0 ? [{ amount: paid, method: 'upi', date }] : [],
    amountPaid: paid, balance: r2(t.grandTotal - paid), status: paymentStatus(t.grandTotal, paid),
    createdBy: admin._id,
  });
}

console.log('Seed complete.\n  Admin : admin@billing.com / Admin@123\n  Staff : staff@billing.com / Staff@123');
await mongoose.disconnect();

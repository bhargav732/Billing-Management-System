import mongoose from 'mongoose';

// Atomic sequence generator used for invoice numbers
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });

export default mongoose.model('Counter', counterSchema);

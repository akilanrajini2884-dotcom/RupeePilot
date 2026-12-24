import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      index: true,
    },
    cycleKey: {
      type: String,
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    amount: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
    },
    category: {
      type: String,
      default: 'Others',
      trim: true,
    },
    subCategory: {
      type: String,
      default: '',
      trim: true,
    },
    mode: {
      type: String,
      default: 'UPI',
      trim: true,
    },
    source: {
      type: String,
      enum: ['manual', 'csv', 'voice', 'image', 'autopay'],
      default: 'manual',
    },
    isMaintenance: {
      type: Boolean,
      default: false,
    },
    isEmi: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, cycleKey: 1 });

export function serializeTransaction(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(obj._id),
    userId: String(obj.userId),
    date: obj.date,
    cycleKey: obj.cycleKey,
    description: obj.description,
    amount: obj.amount,
    type: obj.type,
    category: obj.category,
    subCategory: obj.subCategory || '',
    mode: obj.mode || 'UPI',
    source: obj.source || 'manual',
    isMaintenance: Boolean(obj.isMaintenance),
    isEmi: Boolean(obj.isEmi),
    createdAt: obj.createdAt,
  };
}

export default mongoose.model('Transaction', transactionSchema);

import mongoose from 'mongoose';

const autopaySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    category: {
      type: String,
      default: 'Subscription',
      trim: true,
    },
    dueDay: {
      type: Number,
      required: true,
      min: 1,
      max: 31,
    },
    frequency: {
      type: String,
      enum: ['monthly', 'quarterly', 'yearly'],
      default: 'monthly',
    },
    mode: {
      type: String,
      default: 'Auto-Debit',
      trim: true,
    },
    active: {
      type: Boolean,
      default: true,
    },
    lastLoggedDate: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

export function serializeAutopay(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(obj._id),
    userId: String(obj.userId),
    title: obj.title,
    amount: obj.amount,
    category: obj.category,
    dueDay: obj.dueDay,
    frequency: obj.frequency || 'monthly',
    mode: obj.mode || 'Auto-Debit',
    active: obj.active !== false,
    lastLoggedDate: obj.lastLoggedDate || '',
    createdAt: obj.createdAt,
  };
}

export default mongoose.model('Autopay', autopaySchema);

import mongoose from 'mongoose';

const goalSchema = new mongoose.Schema(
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
    category: {
      type: String,
      default: 'General',
      trim: true,
    },
    targetAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    currentAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    monthlyContribution: {
      type: Number,
      default: 0,
      min: 0,
    },
    expectedReturnPct: {
      type: Number,
      default: 10,
      min: 0,
      max: 40,
    },
    targetDate: {
      type: String,
      default: 'Dec 2028',
      trim: true,
    },
    instrument: {
      type: String,
      default: 'Mutual Fund SIP',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 400,
    },
    rewardClaimed: {
      type: Boolean,
      default: false,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

goalSchema.index({ userId: 1, category: 1 });

export function serializeGoal(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(obj._id),
    userId: String(obj.userId),
    title: obj.title,
    category: obj.category,
    targetAmount: obj.targetAmount,
    currentAmount: obj.currentAmount,
    monthlyContribution: obj.monthlyContribution,
    expectedReturnPct: obj.expectedReturnPct ?? 10,
    targetDate: obj.targetDate,
    instrument: obj.instrument,
    notes: obj.notes || '',
    rewardClaimed: Boolean(obj.rewardClaimed),
    meta: obj.meta || {},
    createdAt: obj.createdAt,
  };
}

export default mongoose.model('Goal', goalSchema);

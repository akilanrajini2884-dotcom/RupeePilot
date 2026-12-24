import mongoose from 'mongoose';

const monthlyCycleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Fixed 12-slot ring buffer (0..11) per user so history loops cleanly across 12 months
    slotIndex: {
      type: Number,
      required: true,
      min: 0,
      max: 11,
    },
    cycleKey: {
      type: String,
      required: true, // e.g., '2026-12'
    },
    startDate: {
      type: String,
      required: true,
    },
    endDate: {
      type: String,
      required: true,
    },
    salaryDay: {
      type: Number,
      required: true,
      min: 1,
      max: 28,
    },
    income: { type: Number, default: 0 },
    spending: { type: Number, default: 0 },
    emi: { type: Number, default: 0 },
    savings: { type: Number, default: 0 },
    spendingPct: { type: Number, default: 0 },
    savingsPct: { type: Number, default: 0 },
    maxSpendCategory: { type: String, default: '' },
    maxSpendAmount: { type: Number, default: 0 },
    maxSpendItem: { type: mongoose.Schema.Types.Mixed, default: null },
    categoryBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
    vehicleBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

monthlyCycleSchema.index({ userId: 1, slotIndex: 1 }, { unique: true });

export default mongoose.model('MonthlyCycle', monthlyCycleSchema);

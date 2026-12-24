import mongoose from 'mongoose';

const rewardLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    points: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      maxlength: 160,
    },
    source: {
      type: String,
      enum: ['transaction', 'checkin', 'goal', 'budget', 'game', 'voice', 'receipt', 'community', 'autopay', 'blend'],
      default: 'transaction',
    },
  },
  { timestamps: true }
);

rewardLogSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('RewardLog', rewardLogSchema);

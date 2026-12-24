import mongoose from 'mongoose';

export const DEFAULT_CATEGORIES = [
  'Family',
  'Friends',
  'Workplace',
  'Food',
  'Vehicle',
  'Education',
  'Marriage',
  'Gold & Jewellery',
  'House Loan',
  'Future Scope',
  'EMI & Loans',
  'Rent & Housing',
  'Groceries',
  'Bills',
  'Shopping',
  'SIP & Investments',
  'Salary',
  'Freelance',
  'Others',
];

const userSchema = new mongoose.Schema(
  {
    userCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      default: null,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      default: undefined,
    },
    avatar: {
      type: String,
      default: '',
    },
    age: {
      type: Number,
      min: 10,
      max: 120,
      default: null,
    },
    gender: {
      type: String,
      enum: ['', 'Male', 'Female', 'Other', 'Prefer not to say'],
      default: '',
    },
    occupation: {
      type: String,
      default: '',
      maxlength: 80,
    },
    city: {
      type: String,
      default: '',
      maxlength: 80,
    },
    bio: {
      type: String,
      default: '',
      maxlength: 240,
    },
    themeMode: {
      type: String,
      enum: ['dark', 'light', 'system'],
      default: 'dark',
    },
    language: {
      type: String,
      default: 'en',
      maxlength: 32,
    },
    salaryDay: {
      type: Number,
      min: 1,
      max: 28,
      default: 1,
    },
    points: {
      type: Number,
      default: 0,
      min: 0,
    },
    streakCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    longestStreak: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastCheckInDate: {
      type: String,
      default: '',
    },
    badges: {
      type: [String],
      default: [],
    },
    categories: {
      type: [String],
      default: () => [...DEFAULT_CATEGORIES],
    },
    blendedWithUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    blendRequestFromUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    budget: {
      monthlyIncome: { type: Number, default: 0 },
      monthlyLimit: { type: Number, default: 0 },
      monthlyBudget: { type: Number, default: 0 },
      monthlyEmi: { type: Number, default: 0 },
      emergencyFundTarget: { type: Number, default: 0 },
      emergencyFundCurrent: { type: Number, default: 0 },
      categories: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
  },
  { timestamps: true }
);

export function serializeUser(user) {
  if (!user) return null;
  const obj = user.toObject ? user.toObject() : user;
  return {
    id: String(obj._id),
    userCode: obj.userCode,
    name: obj.name,
    email: obj.email,
    avatar: obj.avatar || '',
    age: obj.age ?? null,
    gender: obj.gender || '',
    occupation: obj.occupation || '',
    city: obj.city || '',
    bio: obj.bio || '',
    themeMode: obj.themeMode || 'dark',
    language: obj.language || 'en',
    salaryDay: obj.salaryDay || 1,
    points: obj.points || 0,
    streakCount: obj.streakCount || 0,
    longestStreak: obj.longestStreak || 0,
    lastCheckInDate: obj.lastCheckInDate || '',
    badges: Array.isArray(obj.badges) ? obj.badges : [],
    categories: Array.isArray(obj.categories) && obj.categories.length > 0
      ? obj.categories
      : DEFAULT_CATEGORIES,
    blendedWithUserId: obj.blendedWithUserId ? String(obj.blendedWithUserId) : null,
    blendRequestFromUserId: obj.blendRequestFromUserId
      ? String(obj.blendRequestFromUserId)
      : null,
    budget: obj.budget || {
      monthlyIncome: 0,
      monthlyLimit: 0,
      monthlyBudget: 0,
      monthlyEmi: 0,
      emergencyFundTarget: 0,
      emergencyFundCurrent: 0,
      categories: {},
    },
    hasPassword: Boolean(obj.passwordHash),
    isGoogleLinked: Boolean(obj.googleId),
    createdAt: obj.createdAt,
  };
}

export default mongoose.model('User', userSchema);

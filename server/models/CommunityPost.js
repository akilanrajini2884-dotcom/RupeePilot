import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    authorAvatar: {
      type: String,
      default: '',
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
  },
  { timestamps: true }
);

const communityPostSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    authorAvatar: {
      type: String,
      default: '',
    },
    tag: {
      type: String,
      enum: ['Tip', 'Milestone', 'Question', 'Streak', 'Savings'],
      default: 'Tip',
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 800,
    },
    likes: {
      type: [mongoose.Schema.Types.ObjectId],
      default: [],
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export function serializePost(doc, viewerId = null) {
  const obj = doc.toObject ? doc.toObject() : doc;
  const likesArr = Array.isArray(obj.likes) ? obj.likes.map(String) : [];
  return {
    id: String(obj._id),
    authorId: String(obj.userId),
    authorName: obj.authorName,
    authorAvatar: obj.authorAvatar || '',
    tag: obj.tag || 'Tip',
    content: obj.content,
    likesCount: likesArr.length,
    likedByMe: viewerId ? likesArr.includes(String(viewerId)) : false,
    comments: (obj.comments || []).map((c) => ({
      id: String(c._id),
      authorId: String(c.userId),
      authorName: c.authorName,
      authorAvatar: c.authorAvatar || '',
      text: c.text,
      createdAt: c.createdAt,
    })),
    createdAt: obj.createdAt,
    isMine: viewerId ? String(obj.userId) === String(viewerId) : false,
  };
}

export default mongoose.model('CommunityPost', communityPostSchema);

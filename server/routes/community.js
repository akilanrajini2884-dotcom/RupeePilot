import express from 'express';
import mongoose from 'mongoose';
import CommunityPost, { serializePost } from '../models/CommunityPost.js';
import { requireAuth } from '../middleware/auth.js';
import { awardPoints } from '../utils/rewards.js';

const router = express.Router();
router.use(requireAuth);

// GET /api/community — Public savings feed (never leaks private balances or emails)
router.get('/', async (req, res) => {
  try {
    const query = {};
    if (req.query.tag && req.query.tag !== 'All') {
      query.tag = String(req.query.tag);
    }
    const posts = await CommunityPost.find(query).sort({ createdAt: -1 }).limit(60).lean();
    res.json(posts.map((p) => serializePost(p, req.userId)));
  } catch (err) {
    res.status(500).json({ error: 'Failed to load community feed.', details: err.message });
  }
});

// POST /api/community
router.post('/', async (req, res) => {
  try {
    const content = String(req.body?.content || '').trim();
    const allowedTags = ['Tip', 'Milestone', 'Question', 'Streak', 'Savings'];
    const tag = allowedTags.includes(req.body?.tag) ? req.body.tag : 'Tip';

    if (!content || content.length < 3) {
      return res.status(400).json({ error: 'Share a short tip or milestone (at least 3 characters).' });
    }

    const post = await CommunityPost.create({
      userId: req.userId,
      authorName: req.user.name,
      authorAvatar: req.user.avatar || '',
      tag,
      content: content.slice(0, 800),
      likes: [],
      comments: [],
    });

    await awardPoints(req.userId, 10, `Shared a ${tag} in Community`, 'community');
    res.status(201).json(serializePost(post, req.userId));
  } catch (err) {
    res.status(500).json({ error: 'Failed to publish post.', details: err.message });
  }
});

// POST /api/community/:id/like — atomic toggle
router.post('/:id/like', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const existing = await CommunityPost.findById(id).select('likes').lean();
    if (!existing) return res.status(404).json({ error: 'Post not found.' });

    const alreadyLiked = (existing.likes || []).some((u) => String(u) === String(req.userId));
    const updated = await CommunityPost.findByIdAndUpdate(
      id,
      alreadyLiked ? { $pull: { likes: req.userId } } : { $addToSet: { likes: req.userId } },
      { new: true }
    ).lean();

    res.json(serializePost(updated, req.userId));
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle like.', details: err.message });
  }
});

// POST /api/community/:id/comment
router.post('/:id/comment', async (req, res) => {
  try {
    const { id } = req.params;
    const text = String(req.body?.text || '').trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }
    if (!text) return res.status(400).json({ error: 'Comment text is required.' });

    const updated = await CommunityPost.findByIdAndUpdate(
      id,
      {
        $push: {
          comments: {
            userId: req.userId,
            authorName: req.user.name,
            authorAvatar: req.user.avatar || '',
            text: text.slice(0, 400),
          },
        },
      },
      { new: true }
    ).lean();

    if (!updated) return res.status(404).json({ error: 'Post not found.' });
    await awardPoints(req.userId, 2, 'Commented on a Community post', 'community');
    res.json(serializePost(updated, req.userId));
  } catch (err) {
    res.status(500).json({ error: 'Failed to post comment.', details: err.message });
  }
});

// DELETE /api/community/:id — author only
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid post ID.' });
    }
    const deleted = await CommunityPost.findOneAndDelete({ _id: id, userId: req.userId }).lean();
    if (!deleted) return res.status(404).json({ error: 'Post not found or not authorized.' });
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete post.', details: err.message });
  }
});

export default router;

import React, { useCallback, useEffect, useState } from 'react';
import {
  Heart,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import {
  addCommunityComment,
  createCommunityPost,
  deleteCommunityPost,
  getCommunityPosts,
  toggleCommunityLike,
} from '../api/client';

const TAGS = ['All', 'Tip', 'Milestone', 'Savings', 'Streak', 'Question'];

export default function CommunityPage() {
  const [posts, setPosts] = useState([]);
  const [tagFilter, setTagFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [newContent, setNewContent] = useState('');
  const [newTag, setNewTag] = useState('Tip');
  const [posting, setPosting] = useState(false);
  const [commentTextById, setCommentTextById] = useState({});

  const load = useCallback(async (tag = tagFilter) => {
    setLoading(true);
    try {
      const data = await getCommunityPosts(tag);
      setPosts(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, [tagFilter]);

  useEffect(() => {
    load(tagFilter);
  }, [load, tagFilter]);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!newContent.trim() || posting) return;
    setPosting(true);
    try {
      const created = await createCommunityPost({ content: newContent.trim(), tag: newTag });
      setPosts((prev) => [created, ...prev]);
      setNewContent('');
    } finally {
      setPosting(false);
    }
  };

  const handleLike = async (postId) => {
    const updated = await toggleCommunityLike(postId);
    setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
  };

  const handleComment = async (e, postId) => {
    e.preventDefault();
    const text = (commentTextById[postId] || '').trim();
    if (!text) return;
    const updated = await addCommunityComment(postId, text);
    setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
    setCommentTextById((prev) => ({ ...prev, [postId]: '' }));
  };

  const handleDelete = async (postId) => {
    await deleteCommunityPost(postId);
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-2xl bg-[#5264FF]/15 text-[#5264FF]">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-rp-text">RupeePilot Community</h2>
            <p className="text-xs text-rp-muted">
              Share savings tips, streaks &amp; milestones. Private balances and emails are never shared.
            </p>
          </div>
        </div>

        <form onSubmit={handlePublish} className="space-y-3">
          <textarea
            rows={3}
            required
            maxLength={800}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Share a saving tip, milestone, or ask the community (+10 pts)..."
            className="w-full rounded-2xl bg-rp-input border border-rp-borderStrong px-4 py-3 text-xs text-rp-text placeholder:text-rp-subtle focus:outline-none focus:border-[#5264FF]"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {TAGS.filter((t) => t !== 'All').map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setNewTag(t)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                    newTag === t
                      ? 'bg-[#5264FF] border-[#5264FF] text-white'
                      : 'bg-rp-alt border-rp-border text-rp-muted hover:text-rp-text'
                  }`}
                >
                  #{t}
                </button>
              ))}
            </div>
            <button
              type="submit"
              disabled={posting || !newContent.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#5264FF] hover:bg-[#4355EE] disabled:opacity-50 text-white text-xs font-bold shadow-pill"
            >
              {posting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Post
            </button>
          </div>
        </form>
      </div>

      {/* Filter Bar */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TAGS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTagFilter(t)}
            className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              tagFilter === t
                ? 'bg-[#5264FF] border-[#5264FF] text-white'
                : 'bg-rp-surface border-rp-border text-rp-muted hover:text-rp-text'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Feed */}
      {loading ? (
        <div className="rounded-3xl bg-rp-surface border border-rp-border p-10 text-center text-xs text-rp-muted">
          <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#5264FF]" />
          Loading community feed...
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-3xl bg-rp-surface border border-dashed border-rp-borderStrong p-10 text-center text-xs text-rp-muted">
          No posts in this topic yet — be the first to share a tip!
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="rounded-3xl bg-rp-surface border border-rp-border shadow-soft p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-rp-alt border border-rp-border overflow-hidden flex items-center justify-center shrink-0">
                    {post.authorAvatar ? (
                      <img src={post.authorAvatar} alt={post.authorName} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-rp-muted" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-rp-text">{post.authorName}</p>
                    <p className="text-[11px] text-rp-muted">
                      {new Date(post.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#5264FF]/15 text-[#6B7AFF] text-[10px] font-bold">
                    #{post.tag}
                  </span>
                  {post.isMine && (
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id)}
                      className="p-1.5 rounded-full text-rp-muted hover:text-rp-coral"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-sm text-rp-text leading-relaxed whitespace-pre-wrap">{post.content}</p>

              <div className="flex items-center gap-4 pt-2 border-t border-rp-border text-xs">
                <button
                  type="button"
                  onClick={() => handleLike(post.id)}
                  className={`inline-flex items-center gap-1.5 font-bold transition-colors ${
                    post.likedByMe ? 'text-rp-coral' : 'text-rp-muted hover:text-rp-coral'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-current' : ''}`} />
                  {post.likesCount}
                </button>
                <span className="inline-flex items-center gap-1.5 text-rp-muted font-semibold">
                  <MessageSquare className="w-4 h-4" />
                  {post.comments?.length || 0}
                </span>
              </div>

              {(post.comments || []).length > 0 && (
                <div className="space-y-2 pt-2">
                  {post.comments.map((c) => (
                    <div key={c.id} className="rounded-2xl bg-rp-alt border border-rp-border px-3.5 py-2 text-xs">
                      <span className="font-bold text-rp-text mr-1.5">{c.authorName}:</span>
                      <span className="text-rp-muted">{c.text}</span>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={(e) => handleComment(e, post.id)} className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={commentTextById[post.id] || ''}
                  onChange={(e) =>
                    setCommentTextById((prev) => ({ ...prev, [post.id]: e.target.value }))
                  }
                  placeholder="Write a reply..."
                  className="flex-1 rounded-full bg-rp-input border border-rp-border px-3.5 py-1.5 text-xs text-rp-text focus:outline-none focus:border-[#5264FF]"
                />
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-full bg-rp-alt hover:bg-[#5264FF] hover:text-white border border-rp-border text-xs font-bold text-rp-text transition-colors"
                >
                  Reply
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

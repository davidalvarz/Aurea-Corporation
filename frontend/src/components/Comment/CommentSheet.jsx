import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { X, Heart, BadgeCheck, Loader2, Send, ChevronDown } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import api from '@/api/axios';
import { useAuthStore } from '@/contexts/authStore';
import toast from 'react-hot-toast';

export default function CommentSheet({ postId, onClose }) {
  const { user }  = useAuthStore();
  const [comments, setComments]  = useState([]);
  const [loading,  setLoading]   = useState(true);
  const [text,     setText]      = useState('');
  const [replying, setReplying]  = useState(null); // { id, username }
  const [sending,  setSending]   = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    fetchComments();
  }, [postId]);

  useEffect(() => {
    if (replying) inputRef.current?.focus();
  }, [replying]);

  const fetchComments = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/comments/${postId}`);
      setComments(data.data);
    } catch { toast.error('Could not load comments.'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const { data } = await api.post(`/comments/${postId}`, {
        content:   text.trim(),
        parent_id: replying?.id || null,
      });
      if (replying) {
        setComments(prev => prev.map(c =>
          c.id === replying.id
            ? { ...c, replies_count: (+c.replies_count || 0) + 1 }
            : c
        ));
      } else {
        setComments(prev => [data.data, ...prev]);
      }
      setText('');
      setReplying(null);
    } catch { toast.error('Failed to post comment.'); }
    finally { setSending(false); }
  };

  const toggleLikeComment = async (commentId, isLiked) => {
    setComments(prev => prev.map(c =>
      c.id === commentId
        ? { ...c, is_liked: !isLiked, likes_count: +c.likes_count + (isLiked ? -1 : 1) }
        : c
    ));
    try {
      await api.post(`/likes/comment/${commentId}`);
    } catch {
      setComments(prev => prev.map(c =>
        c.id === commentId
          ? { ...c, is_liked: isLiked, likes_count: +c.likes_count + (isLiked ? 1 : -1) }
          : c
      ));
    }
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 bg-ink/40 z-50"
        onClick={onClose}
      />

      {/* Sheet */}
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        className="fixed bottom-0 left-0 right-0 bg-white z-50 rounded-t-xl
                   flex flex-col max-h-[85dvh] lg:max-h-[70dvh]"
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-cream-dark rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-cream-dark">
          <h3 className="font-serif text-lg">Comments</h3>
          <button onClick={onClose} className="text-ink/40 hover:text-ink transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Comments list */}
        <div className="flex-1 overflow-y-auto py-3 space-y-0.5">
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 size={24} className="animate-spin text-gold" />
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-10">
              <p className="font-sans text-sm text-ink/40">No comments yet. Be the first!</p>
            </div>
          ) : comments.map(comment => (
            <CommentItem
              key={comment.id}
              comment={comment}
              onLike={toggleLikeComment}
              onReply={(id, username) => setReplying({ id, username })}
              currentUserId={user?.id}
            />
          ))}
        </div>

        {/* Input */}
        <div className="border-t border-cream-dark px-4 py-3">
          {replying && (
            <div className="flex items-center gap-2 mb-2 bg-cream px-3 py-1.5 rounded-sm">
              <span className="text-xs font-sans text-ink/60">
                Replying to <strong className="text-ink">@{replying.username}</strong>
              </span>
              <button onClick={() => setReplying(null)} className="ml-auto text-ink/40 hover:text-ink">
                <X size={12} />
              </button>
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex items-center gap-3">
            {user?.avatar_url ? (
              <img src={user.avatar_url} className="avatar w-8 h-8 flex-shrink-0" alt="" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-cream-dark flex-shrink-0" />
            )}
            <input
              ref={inputRef}
              type="text"
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder={replying ? `Reply to @${replying.username}…` : 'Add a comment…'}
              className="flex-1 bg-transparent font-sans text-sm text-ink outline-none placeholder:text-ink/30"
              maxLength={500}
            />
            <button type="submit" disabled={!text.trim() || sending}
              className="text-gold disabled:text-ink/30 transition-colors">
              {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          </form>
        </div>
      </motion.div>
    </>
  );
}

function CommentItem({ comment, onLike, onReply, currentUserId }) {
  const [showReplies, setShowReplies] = useState(false);
  const [replies, setReplies]         = useState([]);
  const [loadingR, setLoadingR]       = useState(false);

  const fetchReplies = async () => {
    if (replies.length) { setShowReplies(v => !v); return; }
    setLoadingR(true);
    try {
      const { data } = await api.get(`/comments/replies/${comment.id}`);
      setReplies(data.data);
      setShowReplies(true);
    } catch { toast.error('Failed to load replies.'); }
    finally { setLoadingR(false); }
  };

  return (
    <div className="px-5 py-2.5">
      <div className="flex gap-3">
        <Link to={`/${comment.username}`} className="flex-shrink-0">
          {comment.avatar_url
            ? <img src={comment.avatar_url} className="avatar w-8 h-8" alt="" />
            : <div className="w-8 h-8 rounded-full bg-cream-dark" />
          }
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="flex items-center gap-1">
                <Link to={`/${comment.username}`}
                  className="text-sm font-sans font-medium text-ink hover:text-gold transition-colors">
                  {comment.username}
                </Link>
                {comment.is_verified && <BadgeCheck size={11} className="text-gold fill-gold" />}
              </span>
              <p className="text-sm font-sans text-ink/80 leading-relaxed mt-0.5">
                {comment.content}
              </p>
            </div>
            <button onClick={() => onLike(comment.id, comment.is_liked)}
              className="flex flex-col items-center gap-0.5 flex-shrink-0 mt-0.5">
              <Heart size={14} strokeWidth={1.5}
                className={comment.is_liked ? 'fill-red-500 text-red-500' : 'text-ink/40'} />
              {+comment.likes_count > 0 && (
                <span className="text-[10px] text-ink/40">{comment.likes_count}</span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-3 mt-1.5">
            <span className="text-[11px] text-ink/30 font-sans">
              {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
            </span>
            <button onClick={() => onReply(comment.id, comment.username)}
              className="text-[11px] text-ink/40 hover:text-ink font-sans font-medium transition-colors">
              Reply
            </button>
          </div>

          {/* Replies */}
          {+comment.replies_count > 0 && (
            <button onClick={fetchReplies}
              className="flex items-center gap-1 mt-2 text-xs font-sans font-medium text-ink/50 hover:text-ink transition-colors">
              {loadingR ? <Loader2 size={11} className="animate-spin" /> : <ChevronDown size={11} />}
              {showReplies ? 'Hide' : `View ${comment.replies_count}`} replies
            </button>
          )}

          {showReplies && replies.map(r => (
            <div key={r.id} className="flex gap-2 mt-2.5 ml-2">
              {r.avatar_url
                ? <img src={r.avatar_url} className="avatar w-6 h-6 flex-shrink-0" alt="" />
                : <div className="w-6 h-6 rounded-full bg-cream-dark flex-shrink-0" />
              }
              <div>
                <span className="text-xs font-sans font-medium text-ink">{r.username} </span>
                <span className="text-xs font-sans text-ink/70">{r.content}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

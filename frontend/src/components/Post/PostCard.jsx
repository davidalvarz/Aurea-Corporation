import { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal, ChevronLeft, ChevronRight, Smile } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import api from '@/api/axios';
import { useAuthStore } from '@/contexts/authStore';
import { useLang } from '@/contexts/LanguageContext';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import CommentSheet from '@/components/Comment/CommentSheet';
import clsx from 'clsx';

export default function PostCard({ post: initialPost }) {
  const { user }  = useAuthStore();
  const { t }     = useLang();
  const navigate  = useNavigate();
  const [post]    = useState(initialPost);
  const [mediaIdx, setMediaIdx]    = useState(0);
  const [liked,    setLiked]       = useState(!!post.is_liked);
  const [count,    setCount]       = useState(+post.likes_count || 0);
  const [saved,    setSaved]       = useState(!!post.is_saved);
  const [heartAnim,setHeartAnim]   = useState(false);
  const [commentsOpen,setCommentsOpen] = useState(false);

  const media = post.media?.filter(Boolean) || [];
  const current = media[mediaIdx];
  const isVideo = current?.media_type === 'video'
    || current?.media_url?.match(/\.(mp4|webm)$/i);

  const toggleLike = useCallback(async () => {
    const next = !liked;
    setLiked(next);
    setCount(c => c + (next ? 1 : -1));
    if (next) { setHeartAnim(true); setTimeout(() => setHeartAnim(false), 800); }
    try { await api.post(`/likes/post/${post.id}`); }
    catch { setLiked(!next); setCount(c => c + (next ? -1 : 1)); }
  }, [liked, post.id]);

  const toggleSave = useCallback(async () => {
    setSaved(v => !v);
    try { await api.post(`/saves/${post.id}`); }
    catch { setSaved(v => !v); }
  }, [post.id]);

  const timeAgo = formatDistanceToNow(new Date(post.created_at), { addSuffix: true });

  return (
    <>
      <article style={{ background:'var(--surface)', borderBottom:'1px solid var(--border)' }}>
        {/* ── Header ── */}
        <div className="flex items-center justify-between px-3 py-2.5">
          <Link to={`/${post.username}`} className="flex items-center gap-2.5 min-w-0">
            {post.avatar_url
              ? <img src={post.avatar_url} className="avatar-ig w-8 h-8 flex-shrink-0" alt="" />
              : <div className="avatar-ig w-8 h-8 flex-shrink-0 flex items-center justify-center text-xs font-bold"
                     style={{ color:'var(--muted)' }}>{post.username?.[0]?.toUpperCase()}</div>
            }
            <div className="flex items-center gap-1 min-w-0">
              <span className="text-sm font-semibold truncate" style={{ color:'var(--text)' }}>{post.username}</span>
              {post.is_verified && <VerifiedBadge size={15} />}
              {post.location && (
                <>
                  <span style={{ color:'var(--muted)' }} className="mx-0.5">·</span>
                  <span className="text-xs truncate" style={{ color:'var(--muted)' }}>{post.location}</span>
                </>
              )}
            </div>
          </Link>
          <button onClick={() => navigate(`/p/${post.id}`)} className="p-1 flex-shrink-0"
            style={{ color:'var(--text)' }}>
            <MoreHorizontal size={20} />
          </button>
        </div>

        {/* ── Media ── */}
        <div className="relative overflow-hidden select-none"
             style={{ background:'#000', aspectRatio:'1/1', maxHeight:'470px' }}
             onDoubleClick={() => { if (!liked) toggleLike(); }}>
          {media.length > 0 ? (
            isVideo
              ? <video src={current.media_url} controls playsInline
                       className="w-full h-full object-contain" />
              : <img src={current.media_url} alt="Post"
                     className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center"
                 style={{ color:'var(--muted)' }}>No media</div>
          )}

          {/* Double-tap heart */}
          <AnimatePresence>
            {heartAnim && (
              <motion.div initial={{ scale:0, opacity:1 }} animate={{ scale:1.3, opacity:0 }}
                transition={{ duration:0.7 }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <Heart size={90} className="text-white fill-white drop-shadow-xl" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Carousel arrows */}
          {media.length > 1 && (
            <>
              {mediaIdx > 0 && (
                <button onClick={() => setMediaIdx(i => i-1)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm">
                  <ChevronLeft size={16} className="text-[#262626]" />
                </button>
              )}
              {mediaIdx < media.length-1 && (
                <button onClick={() => setMediaIdx(i => i+1)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-sm">
                  <ChevronRight size={16} className="text-[#262626]" />
                </button>
              )}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
                {media.map((_,i) => (
                  <div key={i} className="w-1.5 h-1.5 rounded-full transition-all"
                       style={{ background: i===mediaIdx ? '#0095F6' : 'rgba(255,255,255,0.7)' }} />
                ))}
              </div>
            </>
          )}
        </div>

        {/* ── Actions ── */}
        <div className="px-3 pt-2.5 pb-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3.5">
              <button onClick={toggleLike} className="active:scale-90 transition-transform">
                <Heart size={24} strokeWidth={liked ? 0 : 1.5}
                  className={liked ? 'fill-red-500 text-red-500' : ''}
                  style={!liked ? { color:'var(--text)' } : {}} />
              </button>
              <button onClick={() => setCommentsOpen(true)} className="active:scale-90 transition-transform"
                style={{ color:'var(--text)' }}>
                <MessageCircle size={24} strokeWidth={1.5} />
              </button>
              <button className="active:scale-90 transition-transform" style={{ color:'var(--text)' }}>
                <Send size={22} strokeWidth={1.5} />
              </button>
            </div>
            <button onClick={toggleSave} className="active:scale-90 transition-transform"
              style={{ color:'var(--text)' }}>
              <Bookmark size={24} strokeWidth={1.5} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>

          {count > 0 && (
            <p className="text-sm font-semibold mb-1.5" style={{ color:'var(--text)' }}>
              {count.toLocaleString()} {count === 1 ? t('like') : t('likes')}
            </p>
          )}
          {post.caption && (
            <p className="text-sm leading-relaxed mb-1" style={{ color:'var(--text)' }}>
              <Link to={`/${post.username}`} className="font-semibold mr-1.5"
                style={{ color:'var(--text)' }}>{post.username}</Link>
              {post.caption}
            </p>
          )}
          {+post.comments_count > 0 && (
            <button onClick={() => setCommentsOpen(true)} className="text-sm block mb-1"
              style={{ color:'var(--muted)' }}>
              {t('viewComments')} {post.comments_count} {t('comments')}
            </button>
          )}
          <button onClick={() => setCommentsOpen(true)}
            className="flex items-center gap-2 mt-1.5">
            <Smile size={14} style={{ color:'var(--muted)' }} />
            <span className="text-sm" style={{ color:'var(--muted)' }}>{t('addComment')}</span>
          </button>
          <p className="text-[10px] uppercase tracking-wide mt-2" style={{ color:'var(--muted)' }}>
            {timeAgo}
          </p>
        </div>
      </article>

      <AnimatePresence>
        {commentsOpen && <CommentSheet postId={post.id} onClose={() => setCommentsOpen(false)} />}
      </AnimatePresence>
    </>
  );
}

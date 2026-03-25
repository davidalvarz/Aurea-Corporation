import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from 'react-query';
import api from '@/api/axios';
import { useAuthStore } from '@/contexts/authStore';
import { useLang } from '@/contexts/LanguageContext';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import { Heart, MessageCircle, Bookmark, Send, MoreHorizontal,
         ChevronLeft, ChevronRight, Loader2, Trash2, Edit3, X, Check } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import CommentSheet from '@/components/Comment/CommentSheet';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function PostPage() {
  const { postId }    = useParams();
  const { user }      = useAuthStore();
  const { t }         = useLang();
  const navigate      = useNavigate();
  const queryClient   = useQueryClient();

  const [liked,    setLiked]    = useState(null);
  const [count,    setCount]    = useState(null);
  const [saved,    setSaved]    = useState(null);
  const [mediaIdx, setMediaIdx] = useState(0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [moreOpen,     setMoreOpen]     = useState(false);
  const [editing,      setEditing]      = useState(false);
  const [caption,      setCaption]      = useState('');

  const { data: post, isLoading, error } = useQuery(
    ['post', postId],
    () => api.get(`/posts/${postId}`).then(r => r.data.data),
    {
      onSuccess: (data) => {
        if (liked === null) setLiked(!!data.is_liked);
        if (count === null) setCount(+data.likes_count || 0);
        if (saved === null) setSaved(!!data.is_saved);
        if (!editing) setCaption(data.caption || '');
      },
    }
  );

  const toggleLike = async () => {
    const next = !liked;
    setLiked(next); setCount(c => c + (next ? 1 : -1));
    try { await api.post(`/likes/post/${postId}`); }
    catch { setLiked(!next); setCount(c => c + (next ? -1 : 1)); }
  };

  const toggleSave = async () => {
    setSaved(v => !v);
    try { await api.post(`/saves/${postId}`); }
    catch { setSaved(v => !v); }
  };

  const handleDelete = async () => {
    if (!confirm(t('deletePost') + '?')) return;
    try {
      await api.delete(`/posts/${postId}`);
      toast.success('Post deleted.');
      navigate(`/${user.username}`);
    } catch { toast.error('Failed to delete.'); }
  };

  const handleEditSave = async () => {
    try {
      await api.patch(`/posts/${postId}`, { caption });
      queryClient.invalidateQueries(['post', postId]);
      setEditing(false);
      toast.success('Caption updated!');
    } catch { toast.error('Failed.'); }
  };

  if (isLoading) return (
    <div className="flex justify-center items-center min-h-[60dvh]">
      <Loader2 size={28} className="animate-spin" style={{ color:'var(--muted)' }} />
    </div>
  );

  if (error || !post) return (
    <div className="text-center py-16 space-y-3 px-4">
      <p className="text-xl font-bold" style={{ color:'var(--text)' }}>{t('postNotFound')}</p>
      <p className="text-sm" style={{ color:'var(--muted)' }}>{t('postDeleted')}</p>
      <button onClick={() => navigate(-1)} className="btn-brand">{t('back')}</button>
    </div>
  );

  const media   = post.media?.filter(Boolean) || [];
  const current = media[mediaIdx];
  const isVideo = current?.media_type === 'video' || current?.media_url?.match(/\.(mp4|webm)$/i);
  const isOwner = user?.id === post.user_id;
  const timeAgo = formatDistanceToNow(new Date(post.created_at), { addSuffix: true });

  return (
    <>
      <article style={{ background:'var(--surface)', borderBottom:'1px solid var(--border)' }}>
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2.5">
          <Link to={`/${post.username}`} className="flex items-center gap-2.5 min-w-0">
            {post.avatar_url
              ? <img src={post.avatar_url} className="avatar-ig w-8 h-8 flex-shrink-0" alt="" />
              : <div className="avatar-ig w-8 h-8 flex-shrink-0" />
            }
            <div className="flex items-center gap-1 min-w-0">
              <span className="text-sm font-semibold truncate" style={{ color:'var(--text)' }}>{post.username}</span>
              {post.is_verified && <VerifiedBadge size={15} />}
            </div>
          </Link>

          <div className="flex items-center gap-2 relative flex-shrink-0">
            {isOwner && (
              <button onClick={() => setMoreOpen(v => !v)} style={{ color:'var(--text)' }}>
                <MoreHorizontal size={20} />
              </button>
            )}
            {moreOpen && (
              <div className="absolute right-0 top-8 rounded-xl shadow-lg overflow-hidden z-20 w-48"
                   style={{ background:'var(--surface)', border:'1px solid var(--border)' }}>
                <button onClick={() => { setEditing(true); setMoreOpen(false); }}
                  className="flex items-center gap-2 px-4 py-3 text-sm w-full text-left"
                  style={{ color:'var(--text)' }}
                  onMouseEnter={e => e.currentTarget.style.background='var(--border)'}
                  onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                  <Edit3 size={15} /> {t('editCaption')}
                </button>
                <button onClick={handleDelete}
                  className="flex items-center gap-2 px-4 py-3 text-sm w-full text-left text-red-500 hover:bg-red-50">
                  <Trash2 size={15} /> {t('deletePost')}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Media */}
        <div className="relative overflow-hidden"
             style={{ background:'#000', aspectRatio:'1/1', maxHeight:'470px' }}>
          {media.length > 0 ? (
            isVideo
              ? <video src={current.media_url} controls playsInline className="w-full h-full object-contain" />
              : <img src={current.media_url} alt="Post" className="w-full h-full object-cover" />
          ) : null}

          {media.length > 1 && (
            <>
              {mediaIdx > 0 && (
                <button onClick={() => setMediaIdx(i => i-1)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow">
                  <ChevronLeft size={16} className="text-gray-800" />
                </button>
              )}
              {mediaIdx < media.length-1 && (
                <button onClick={() => setMediaIdx(i => i+1)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow">
                  <ChevronRight size={16} className="text-gray-800" />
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

        {/* Actions */}
        <div className="px-3 pt-2.5 pb-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3.5">
              <button onClick={toggleLike} className="active:scale-90 transition-transform">
                <Heart size={24} strokeWidth={(liked??!!post.is_liked) ? 0 : 1.5}
                  className={(liked??!!post.is_liked) ? 'fill-red-500 text-red-500' : ''}
                  style={!(liked??!!post.is_liked) ? { color:'var(--text)' } : {}} />
              </button>
              <button onClick={() => setCommentsOpen(true)} className="active:scale-90" style={{ color:'var(--text)' }}>
                <MessageCircle size={24} strokeWidth={1.5} />
              </button>
              <button className="active:scale-90" style={{ color:'var(--text)' }}>
                <Send size={22} strokeWidth={1.5} />
              </button>
            </div>
            <button onClick={toggleSave} className="active:scale-90" style={{ color:'var(--text)' }}>
              <Bookmark size={24} strokeWidth={1.5} fill={(saved??!!post.is_saved) ? 'currentColor' : 'none'} />
            </button>
          </div>

          {(count+post.likes_count||0) > 0 && (
            <p className="text-sm font-semibold mb-1.5" style={{ color:'var(--text)' }}>
              {(count+post.likes_count||0).toLocaleString()} {t('likes')}
            </p>
          )}

          {editing ? (
            <div className="space-y-2 mb-2">
              <textarea value={caption} onChange={e => setCaption(e.target.value)}
                rows={3} maxLength={2200} className="input-ig resize-none text-sm w-full" />
              <div className="flex gap-2">
                <button onClick={handleEditSave} className="btn-brand text-xs flex items-center gap-1">
                  <Check size={13}/>{t('save')}
                </button>
                <button onClick={() => { setEditing(false); setCaption(post.caption||''); }}
                  className="btn-gray text-xs flex items-center gap-1">
                  <X size={13}/>{t('cancel')}
                </button>
              </div>
            </div>
          ) : post.caption ? (
            <p className="text-sm leading-relaxed mb-1" style={{ color:'var(--text)' }}>
              <Link to={`/${post.username}`} className="font-semibold mr-1.5" style={{ color:'var(--text)' }}>
                {post.username}
              </Link>
              {post.caption}
            </p>
          ) : null}

          {+post.comments_count > 0 && (
            <button onClick={() => setCommentsOpen(true)} className="text-sm mt-1 block" style={{ color:'var(--muted)' }}>
              {t('viewComments')} {post.comments_count} {t('comments')}
            </button>
          )}
          <p className="text-[10px] uppercase tracking-wide mt-2" style={{ color:'var(--muted)' }}>{timeAgo}</p>
        </div>
      </article>

      <AnimatePresence>
        {commentsOpen && <CommentSheet postId={post.id} onClose={() => setCommentsOpen(false)} />}
      </AnimatePresence>
    </>
  );
}

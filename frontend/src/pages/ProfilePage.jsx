import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from 'react-query';
import { Grid3X3, Bookmark, Loader2, Settings, Lock } from 'lucide-react';
import api from '@/api/axios';
import { useAuthStore } from '@/contexts/authStore';
import { useLang } from '@/contexts/LanguageContext';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import FollowListModal from '@/components/User/FollowListModal';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function ProfilePage() {
  const { username }    = useParams();
  const { user: me }    = useAuthStore();
  const { t }           = useLang();
  const navigate        = useNavigate();
  const queryClient     = useQueryClient();
  const [tab, setTab]   = useState('posts');
  const [followLoading, setFollowLoading] = useState(false);
  const [followModal,   setFollowModal]   = useState(null);
  const isOwn = me?.username === username;

  const { data: profile, isLoading } = useQuery(
    ['profile', username],
    () => api.get(`/users/${username}`).then(r => r.data.data)
  );
  const { data: posts } = useQuery(
    ['userPosts', username],
    () => api.get(`/posts/user/${username}`).then(r => r.data.data)
  );

  const handleFollow = async () => {
    if (!profile) return;
    setFollowLoading(true);
    try {
      const { data } = await api.post(`/followers/${profile.id}/toggle`);
      queryClient.invalidateQueries(['profile', username]);
      toast.success(
        data.data.status === 'following' ? 'Following!' :
        data.data.status === 'requested' ? t('requested') : 'Unfollowed'
      );
    } catch { toast.error('Failed.'); }
    finally { setFollowLoading(false); }
  };

  if (isLoading) return (
    <div className="flex justify-center py-16">
      <Loader2 size={26} className="animate-spin" style={{ color:'var(--muted)' }} />
    </div>
  );
  if (!profile) return (
    <div className="text-center py-16">
      <p className="font-semibold" style={{ color:'var(--text)' }}>{t('notFound')}</p>
    </div>
  );

  const p = profile;

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-start gap-6 mb-4">
          {/* Avatar */}
          <div className="flex-shrink-0">
            {p.avatar_url
              ? <img src={p.avatar_url} className="avatar-ig w-[77px] h-[77px]" alt="" />
              : <div className="avatar-ig w-[77px] h-[77px] flex items-center justify-center">
                  <span className="text-3xl font-bold" style={{ color:'var(--muted)' }}>
                    {p.username?.[0]?.toUpperCase()}
                  </span>
                </div>
            }
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="flex items-center gap-1.5">
                <h1 className="text-xl font-normal" style={{ color:'var(--text)' }}>{p.username}</h1>
                {p.is_verified && <VerifiedBadge size={20} />}
                {p.is_private && <Lock size={13} style={{ color:'var(--muted)' }} />}
              </div>
              {isOwn ? (
                <Link to="/settings" className="btn-gray text-xs px-4 py-[6px] flex items-center gap-1.5">
                  <Settings size={13} /> {t('editProfile')}
                </Link>
              ) : (
                <div className="flex gap-2">
                  <button onClick={handleFollow} disabled={followLoading}
                    className={p.is_following ? 'btn-following' : 'btn-follow'}>
                    {followLoading ? <Loader2 size={12} className="animate-spin" /> :
                     p.is_following ? t('following_btn') :
                     p.follow_requested ? t('requested') : t('follow')}
                  </button>
                  <button onClick={() => navigate('/messages')} className="btn-gray text-xs px-4 py-[6px]">
                    {t('message')}
                  </button>
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="flex gap-5">
              {[
                { label:t('posts'),     val:p.posts_count,     onClick:null },
                { label:t('followers'), val:p.followers_count, onClick:() => setFollowModal('followers') },
                { label:t('following'), val:p.following_count, onClick:() => setFollowModal('following') },
              ].map(s => (
                <button key={s.label} onClick={s.onClick}
                  className={clsx('text-left', s.onClick && 'cursor-pointer hover:opacity-70')}>
                  <p className="font-bold text-sm" style={{ color:'var(--text)' }}>{(+s.val||0).toLocaleString()}</p>
                  <p className="text-sm" style={{ color:'var(--text)' }}>{s.label}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {p.full_name && <p className="text-sm font-semibold mb-0.5" style={{ color:'var(--text)' }}>{p.full_name}</p>}
        {p.bio && <p className="text-sm leading-snug whitespace-pre-line" style={{ color:'var(--text)' }}>{p.bio}</p>}
        {p.website && (
          <a href={p.website} target="_blank" rel="noopener noreferrer"
            className="text-sm font-semibold text-brand hover:underline mt-0.5 block">
            {p.website.replace(/^https?:\/\//, '')}
          </a>
        )}
      </div>

      {/* Tabs */}
      <div className="divider-ig" />
      <div className="flex">
        {[
          { key:'posts', icon:Grid3X3, label:t('posts').toUpperCase() },
          ...(isOwn ? [{ key:'saved', icon:Bookmark, label:t('savedPosts') }] : []),
        ].map(({ key, icon:Icon, label }) => (
          <button key={key} onClick={() => setTab(key)}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 text-[11px] font-semibold tracking-widest border-t transition-all"
            style={{
              borderColor: tab===key ? 'var(--text)' : 'transparent',
              color: tab===key ? 'var(--text)' : 'var(--muted)',
              marginTop: '-1px',
            }}>
            <Icon size={13} strokeWidth={tab===key?2.5:1.5} />{label}
          </button>
        ))}
      </div>

      {/* Posts grid */}
      {posts?.isPrivate ? (
        <div className="text-center py-14 space-y-2">
          <Lock size={40} className="mx-auto" strokeWidth={1} style={{ color:'var(--text)' }} />
          <p className="font-semibold text-base" style={{ color:'var(--text)' }}>{t('privateAccountMsg')}</p>
          <p className="text-sm" style={{ color:'var(--muted)' }}>{t('followToSee')}</p>
        </div>
      ) : !posts?.length ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full border-2 flex items-center justify-center mx-auto mb-3"
               style={{ borderColor:'var(--text)' }}>
            <Grid3X3 size={24} strokeWidth={1.5} style={{ color:'var(--text)' }} />
          </div>
          <p className="font-bold text-xl" style={{ color:'var(--text)' }}>{t('noPosts')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-[2px]">
          {(posts||[]).map(post => {
            const m = post.media?.[0];
            return (
              <Link key={post.id} to={`/p/${post.id}`}
                className="aspect-square overflow-hidden group relative"
                style={{ background:'var(--border)' }}>
                {m && (
                  m.media_type === 'video'
                    ? <video src={m.media_url} className="w-full h-full object-cover transition-opacity group-hover:opacity-80" muted />
                    : <img src={m.media_url} alt="" className="w-full h-full object-cover transition-opacity group-hover:opacity-80" />
                )}
              </Link>
            );
          })}
        </div>
      )}

      {followModal && (
        <FollowListModal username={username} type={followModal} onClose={() => setFollowModal(null)} />
      )}
    </div>
  );
}

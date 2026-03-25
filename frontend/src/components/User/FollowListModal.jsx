import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2 } from 'lucide-react';
import api from '@/api/axios';
import { useAuthStore } from '@/contexts/authStore';
import { useLang } from '@/contexts/LanguageContext';
import VerifiedBadge from '@/components/common/VerifiedBadge';
import toast from 'react-hot-toast';

export default function FollowListModal({ username, type, onClose }) {
  const { user: me } = useAuthStore();
  const { t }        = useLang();
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState({});

  useEffect(() => {
    const ep = type === 'followers'
      ? `/followers/${username}/followers`
      : `/followers/${username}/following`;
    api.get(ep).then(({ data }) => setUsers(data.data)).finally(() => setLoading(false));
  }, [username, type]);

  const handleFollow = async (userId) => {
    try {
      await api.post(`/followers/${userId}/toggle`);
      setFollowing(f => ({ ...f, [userId]: !f[userId] }));
    } catch { toast.error('Failed.'); }
  };

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background:'rgba(0,0,0,0.65)' }}
        onClick={e => e.target === e.currentTarget && onClose()}>

        <motion.div initial={{ scale:0.95 }} animate={{ scale:1 }} exit={{ scale:0.95 }}
          className="w-full max-w-[400px] rounded-xl overflow-hidden flex flex-col"
          style={{ background:'var(--surface)', maxHeight:'80dvh' }}>

          <div className="flex items-center justify-between px-4 py-3 flex-shrink-0 divider-ig">
            <h3 className="font-bold text-base" style={{ color:'var(--text)' }}>
              {type === 'followers' ? t('followers') : t('following')}
            </h3>
            <button onClick={onClose} style={{ color:'var(--text)' }}><X size={20} /></button>
          </div>

          <div className="overflow-y-auto flex-1">
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 size={24} className="animate-spin" style={{ color:'var(--muted)' }} />
              </div>
            ) : users.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-sm" style={{ color:'var(--muted)' }}>No {type} yet</p>
              </div>
            ) : users.map(u => (
              <div key={u.id} className="flex items-center gap-3 px-4 py-2.5 transition-colors"
                   style={{ borderBottom:'1px solid var(--border)' }}
                   onMouseEnter={e => e.currentTarget.style.background='var(--bg)'}
                   onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                <Link to={`/${u.username}`} onClick={onClose} className="flex-shrink-0">
                  {u.avatar_url
                    ? <img src={u.avatar_url} className="avatar-ig w-11 h-11" alt="" />
                    : <div className="avatar-ig w-11 h-11" />
                  }
                </Link>
                <Link to={`/${u.username}`} onClick={onClose} className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-semibold truncate" style={{ color:'var(--text)' }}>{u.username}</span>
                    {u.is_verified && <VerifiedBadge size={14} />}
                  </div>
                  {u.full_name && <p className="text-xs truncate" style={{ color:'var(--muted)' }}>{u.full_name}</p>}
                </Link>
                {u.id !== me?.id && (
                  <button onClick={() => handleFollow(u.id)}
                    className={u.is_following || following[u.id] ? 'btn-following' : 'btn-follow'}>
                    {u.is_following || following[u.id] ? t('following_btn') : t('follow')}
                  </button>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

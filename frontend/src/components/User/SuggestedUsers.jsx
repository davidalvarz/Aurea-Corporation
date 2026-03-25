import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'react-query';
import { BadgeCheck } from 'lucide-react';
import api from '@/api/axios';
import toast from 'react-hot-toast';

export default function SuggestedUsers() {
  const { data } = useQuery('suggested',
    () => api.get('/users/suggestions').then(r => r.data.data)
  );
  const [following, setFollowing] = useState({});

  const handleFollow = async (userId) => {
    try {
      await api.post(`/followers/${userId}/toggle`);
      setFollowing(f => ({ ...f, [userId]: true }));
    } catch { toast.error('Failed to follow.'); }
  };

  if (!data?.length) return null;

  return (
    <div className="card p-4">
      <p className="text-xs font-sans font-medium text-ink/40 tracking-wide uppercase mb-3">Suggested</p>
      <div className="space-y-3">
        {data.slice(0, 5).map(u => (
          <div key={u.id} className="flex items-center gap-2.5">
            <Link to={`/${u.username}`}>
              {u.avatar_url
                ? <img src={u.avatar_url} className="avatar w-9 h-9" alt="" />
                : <div className="w-9 h-9 rounded-full bg-cream-dark" />
              }
            </Link>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1">
                <Link to={`/${u.username}`} className="text-sm font-sans font-medium text-ink hover:text-gold transition-colors truncate">
                  {u.username}
                </Link>
                {u.is_verified && <BadgeCheck size={11} className="text-gold fill-gold" />}
              </div>
            </div>
            <button onClick={() => handleFollow(u.id)} disabled={following[u.id]}
              className={`text-xs font-sans font-medium transition-colors flex-shrink-0
                ${following[u.id] ? 'text-ink/30' : 'text-gold hover:text-gold-dark'}`}>
              {following[u.id] ? 'Following' : 'Follow'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

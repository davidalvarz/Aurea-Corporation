import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { Search, BadgeCheck, Hash, X, Loader2 } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { useLang } from '@/contexts/LanguageContext';
import { useAuthStore } from '@/contexts/authStore';
import toast from 'react-hot-toast';

export default function SearchPage() {
  const { t }    = useLang();
  const { user } = useAuthStore();
  const [query,   setQuery]   = useState('');
  const [results, setResults] = useState({ users:[], hashtags:[] });
  const [loading, setLoading] = useState(false);
  const [suggested, setSuggested] = useState([]);
  const [following, setFollowing] = useState({});
  const debouncedQ = useDebounce(query, 400);

  // Load suggested users when no query
  useEffect(() => {
    api.get('/users/suggestions').then(({ data }) => setSuggested(data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (debouncedQ.length < 2) { setResults({ users:[], hashtags:[] }); return; }
    setLoading(true);
    api.get(`/search?q=${encodeURIComponent(debouncedQ)}`)
      .then(({ data }) => setResults(data.data || { users:[], hashtags:[] }))
      .catch(() => setResults({ users:[], hashtags:[] }))
      .finally(() => setLoading(false));
  }, [debouncedQ]);

  const handleFollow = async (userId) => {
    try {
      await api.post(`/followers/${userId}/toggle`);
      setFollowing(f => ({ ...f, [userId]: !f[userId] }));
    } catch { toast.error('Failed.'); }
  };

  const showResults = debouncedQ.length >= 2;
  const displayUsers = showResults ? (results.users || []) : suggested;

  return (
    <div style={{ background:'var(--bg)', minHeight:'100dvh' }}>
      {/* Search bar - sticky */}
      <div className="sticky top-0 z-10 px-4 py-3"
           style={{ background:'var(--surface)', borderBottom:'1px solid var(--border)' }}>
        <div className="relative flex items-center gap-2 rounded-xl px-3 py-2.5"
             style={{ background:'var(--bg)', border:'1px solid var(--border)' }}>
          <Search size={16} style={{ color:'var(--muted)' }} className="flex-shrink-0" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color:'var(--text)' }}
            placeholder={t('searchPeople')}
            autoFocus
          />
          {loading && <Loader2 size={15} className="animate-spin flex-shrink-0" style={{ color:'var(--muted)' }} />}
          {query && !loading && (
            <button onClick={() => setQuery('')} className="flex-shrink-0" style={{ color:'var(--muted)' }}>
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Section label */}
      {!showResults && suggested.length > 0 && (
        <div className="px-4 py-3">
          <p className="text-sm font-bold" style={{ color:'var(--text)' }}>Suggested</p>
        </div>
      )}

      {/* Users list */}
      {displayUsers.map(u => (
        <div key={u.id} className="flex items-center gap-3 px-4 py-2.5 transition-colors"
             style={{ borderBottom:'1px solid var(--border)' }}
             onMouseEnter={e => e.currentTarget.style.background='var(--border)'}
             onMouseLeave={e => e.currentTarget.style.background='transparent'}>
          <Link to={`/${u.username}`} className="flex-shrink-0">
            {u.avatar_url
              ? <img src={u.avatar_url} className="avatar-ig w-11 h-11" alt=""/>
              : <div className="avatar-ig w-11 h-11 flex items-center justify-center text-sm font-bold"
                     style={{ color:'var(--muted)' }}>{u.username?.[0]?.toUpperCase()}</div>
            }
          </Link>
          <Link to={`/${u.username}`} className="flex-1 min-w-0">
            <div className="flex items-center gap-1">
              <span className="text-sm font-semibold" style={{ color:'var(--text)' }}>{u.username}</span>
              {u.is_verified && <BadgeCheck size={13} className="text-brand fill-brand"/>}
            </div>
            {u.full_name && <p className="text-xs truncate" style={{ color:'var(--muted)' }}>{u.full_name}</p>}
          </Link>
          {u.id !== user?.id && (
            <button onClick={() => handleFollow(u.id)}
              className={following[u.id] || u.is_following ? 'btn-following' : 'btn-follow'}>
              {following[u.id] || u.is_following ? t('following_btn') : t('follow')}
            </button>
          )}
        </div>
      ))}

      {/* Hashtags */}
      {showResults && results.hashtags?.map(h => (
        <div key={h.id} className="flex items-center gap-3 px-4 py-2.5"
             style={{ borderBottom:'1px solid var(--border)' }}>
          <div className="w-11 h-11 rounded-full flex items-center justify-center"
               style={{ background:'var(--border)' }}>
            <Hash size={20} style={{ color:'var(--text)' }}/>
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color:'var(--text)' }}>#{h.tag}</p>
            <p className="text-xs" style={{ color:'var(--muted)' }}>{h.post_count} posts</p>
          </div>
        </div>
      ))}

      {/* No results */}
      {showResults && !loading && !results.users?.length && !results.hashtags?.length && (
        <div className="text-center py-12">
          <p className="font-semibold" style={{ color:'var(--text)' }}>No results for "{debouncedQ}"</p>
          <p className="text-sm mt-1" style={{ color:'var(--muted)' }}>Try a different search term.</p>
        </div>
      )}
    </div>
  );
}

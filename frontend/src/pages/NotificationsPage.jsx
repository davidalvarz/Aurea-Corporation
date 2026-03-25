import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import api from '@/api/axios';
import { useNotificationStore } from '@/contexts/notificationStore';
import { Loader2, Check, X } from 'lucide-react';
import { useSocket } from '@/contexts/SocketContext';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const TYPE_TEXT = {
  like_post:             'liked your photo.',
  like_comment:          'liked your comment.',
  comment:               'commented on your post.',
  reply:                 'replied to your comment.',
  follow:                'started following you.',
  follow_request:        'wants to follow you.',
  follow_accepted:       'accepted your follow request.',
  verification_approved: 'Your account is now verified ✓',
  verification_rejected: 'Verification was not approved.',
  message:               'sent you a message.',
};

export default function NotificationsPage() {
  const [notifs,  setNotifs]  = useState([]);
  const [loading, setLoading] = useState(true);
  const { markAllRead }       = useNotificationStore();
  const { socket }            = useSocket();

  useEffect(() => {
    api.get('/notifications').then(({ data }) => setNotifs(data.data)).finally(() => setLoading(false));
    markAllRead();
  }, []);

  // Real-time new notifications
  useEffect(() => {
    if (!socket) return;
    const handler = (notif) => setNotifs(n => [notif, ...n]);
    socket.on('notification:new', handler);
    return () => socket.off('notification:new', handler);
  }, [socket]);

  const handleFollowResponse = async (actorId, action) => {
    try {
      if (action === 'accept') {
        await api.post(`/followers/${actorId}/accept`);
        toast.success('Follow request accepted');
      } else {
        await api.post(`/followers/${actorId}/reject`);
        toast.success('Follow request declined');
      }
      // Remove from list
      setNotifs(n => n.filter(x => !(x.actor_id === actorId && x.type === 'follow_request')));
    } catch { toast.error('Failed.'); }
  };

  return (
    <div>
      <div className="px-4 pt-4 pb-2" style={{ borderBottom:'1px solid var(--border)', background:'var(--surface)' }}>
        <h2 className="font-bold text-base" style={{ color:'var(--text)' }}>Activity</h2>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 size={24} className="animate-spin" style={{ color:'var(--muted)' }} /></div>
      ) : notifs.length === 0 ? (
        <div className="text-center py-12">
          <p className="font-semibold" style={{ color:'var(--text)' }}>No activity yet</p>
          <p className="text-sm mt-1" style={{ color:'var(--muted)' }}>When people interact with you, you'll see it here.</p>
        </div>
      ) : notifs.map(n => (
        <div key={n.id} className={clsx('flex items-center gap-3 px-4 py-2.5 transition-colors')}
             style={{ background: !n.is_read ? 'rgba(0,149,246,0.04)' : 'transparent', borderBottom:'1px solid var(--border)' }}>
          <Link to={`/${n.actor_username}`} className="flex-shrink-0">
            {n.actor_avatar
              ? <img src={n.actor_avatar} className="avatar-ig w-11 h-11" alt="" />
              : <div className="avatar-ig w-11 h-11" />
            }
          </Link>
          <p className="flex-1 text-sm leading-snug" style={{ color:'var(--text)' }}>
            <Link to={`/${n.actor_username}`} className="font-semibold">{n.actor_username}</Link>
            {' '}<span style={{ color:'var(--text)' }}>{TYPE_TEXT[n.type] || ''}</span>
            {' '}<span className="text-xs" style={{ color:'var(--muted)' }}>
              {formatDistanceToNow(new Date(n.created_at), { addSuffix:true })}
            </span>
          </p>

          {/* Follow request accept/reject buttons */}
          {n.type === 'follow_request' && (
            <div className="flex gap-2 flex-shrink-0">
              <button onClick={() => handleFollowResponse(n.actor_id,'accept')}
                className="btn-follow flex items-center gap-1 text-xs">
                <Check size={12} /> Confirm
              </button>
              <button onClick={() => handleFollowResponse(n.actor_id,'reject')}
                className="btn-gray flex items-center gap-1 text-xs px-3 py-[5px]">
                <X size={12} /> Delete
              </button>
            </div>
          )}

          {/* Post thumbnail */}
          {n.post_thumbnail && n.type !== 'follow_request' && (
            <Link to={`/p/${n.post_id}`} className="flex-shrink-0">
              <img src={n.post_thumbnail} className="w-11 h-11 object-cover" alt="" />
            </Link>
          )}

          {!n.is_read && n.type !== 'follow_request' && (
            <div className="w-2 h-2 rounded-full bg-brand flex-shrink-0" />
          )}
        </div>
      ))}
    </div>
  );
}

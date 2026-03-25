import { NavLink, useNavigate } from 'react-router-dom';
import { Home, Search, PlusSquare, Bell, User } from 'lucide-react';
import { useAuthStore } from '@/contexts/authStore';
import { useNotificationStore } from '@/contexts/notificationStore';
import { useState } from 'react';
import CreatePostModal from '@/components/Post/CreatePostModal';
import clsx from 'clsx';

export default function MobileNav() {
  const { user }        = useAuthStore();
  const { unreadCount } = useNotificationStore();
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 h-12 flex items-center justify-around z-40 lg:hidden px-2"
           style={{ background:'var(--surface)', borderTop:'1px solid var(--border)' }}>
        {[
          { to:'/', icon:Home },
          { to:'/search', icon:Search },
        ].map(({ to, icon:Icon }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) => clsx('p-2 transition-opacity', !isActive && 'opacity-50')}
            style={{ color:'var(--text)' }}>
            {({ isActive }) => <Icon size={24} strokeWidth={isActive?2.5:1.5}/>}
          </NavLink>
        ))}

        <button onClick={() => setCreateOpen(true)} className="p-2" style={{ color:'var(--text)' }}>
          <PlusSquare size={24} strokeWidth={1.5}/>
        </button>

        <NavLink to="/notifications"
          className={({ isActive }) => clsx('relative p-2 transition-opacity', !isActive && 'opacity-50')}
          style={{ color:'var(--text)' }}>
          {({ isActive }) => (<>
            <Bell size={24} strokeWidth={isActive?2.5:1.5}/>
            {unreadCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[14px] h-[14px] bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </>)}
        </NavLink>

        <NavLink to={`/${user?.username}`}
          className={({ isActive }) => clsx('p-2 transition-opacity', !isActive && 'opacity-50')}
          style={{ color:'var(--text)' }}>
          {({ isActive }) => (
            user?.avatar_url
              ? <img src={user.avatar_url} className={clsx('avatar-ig w-6 h-6', isActive && 'ring-2 ring-offset-1')} alt=""/>
              : <User size={24} strokeWidth={isActive?2.5:1.5}/>
          )}
        </NavLink>
      </nav>
      {createOpen && <CreatePostModal onClose={() => setCreateOpen(false)} />}
    </>
  );
}

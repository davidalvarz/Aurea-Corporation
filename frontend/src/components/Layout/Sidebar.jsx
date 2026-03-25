import { NavLink, useNavigate, Link } from 'react-router-dom';
import { Home, Search, Compass, MessageCircle, Heart, PlusSquare,
         User, Menu, BadgeCheck, Settings, LogOut, Shield, Bell } from 'lucide-react';
import { useAuthStore } from '@/contexts/authStore';
import { useNotificationStore } from '@/contexts/notificationStore';
import { useLang } from '@/contexts/LanguageContext';
import { useState } from 'react';
import CreatePostModal from '@/components/Post/CreatePostModal';
import clsx from 'clsx';

export default function Sidebar() {
  const { user, logout }  = useAuthStore();
  const { unreadCount }   = useNotificationStore();
  const { t }             = useLang();
  const navigate          = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);
  const [menuOpen,   setMenuOpen]   = useState(false);

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const navItems = [
    { to:'/',              icon:Home,          label:t('home') },
    { to:'/search',        icon:Search,        label:t('search') },
    { to:'/explore',       icon:Compass,       label:t('explore') },
    { to:'/messages',      icon:MessageCircle, label:t('messages') },
    { to:'/notifications', icon:Bell,          label:t('notifications'), badge:unreadCount },
  ];

  return (
    <>
      <aside className="fixed left-0 top-0 h-dvh hidden lg:flex flex-col z-40 w-[244px] px-3 py-5"
             style={{ background:'var(--surface)', borderRight:'1px solid var(--border)' }}>
        {/* Logo */}
        <Link to="/" className="px-3 py-3 mb-5 block">
          <span className="text-[22px] font-bold tracking-tight" style={{ color:'var(--text)' }}>Aurea</span>
        </Link>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5">
          {navItems.map(({ to, icon:Icon, label, badge }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => clsx('nav-item', isActive && 'nav-item-active')}>
              {({ isActive }) => (<>
                <div className="relative flex-shrink-0">
                  <Icon size={24} strokeWidth={isActive ? 2.5 : 1.5} />
                  {badge > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1">
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                </div>
                <span>{label}</span>
              </>)}
            </NavLink>
          ))}

          <button onClick={() => setCreateOpen(true)} className="nav-item">
            <PlusSquare size={24} strokeWidth={1.5} />
            <span>{t('create')}</span>
          </button>

          <NavLink to={`/${user?.username}`}
            className={({ isActive }) => clsx('nav-item', isActive && 'nav-item-active')}>
            {({ isActive }) => (<>
              {user?.avatar_url
                ? <img src={user.avatar_url} alt=""
                    className={clsx('avatar-ig w-6 h-6 flex-shrink-0', isActive && 'ring-2 ring-offset-1')}
                    style={{ ringColor:'var(--text)' }} />
                : <User size={24} strokeWidth={isActive?2.5:1.5} />
              }
              <span>{t('profile')}</span>
            </>)}
          </NavLink>

          {['admin','moderator'].includes(user?.role) && (
            <NavLink to="/admin"
              className={({ isActive }) => clsx('nav-item', isActive && 'nav-item-active')}>
              {({ isActive }) => (<><Shield size={24} strokeWidth={isActive?2.5:1.5}/><span>{t('admin')}</span></>)}
            </NavLink>
          )}
        </nav>

        {/* More menu */}
        <div className="relative">
          <button onClick={() => setMenuOpen(v => !v)} className="nav-item">
            <Menu size={24} strokeWidth={1.5}/><span>{t('more')}</span>
          </button>

          {menuOpen && (
            <div className="absolute bottom-14 left-0 w-[220px] rounded-2xl shadow-ig-modal overflow-hidden z-50"
                 style={{ background:'var(--surface)', border:'1px solid var(--border)' }}>
              <NavLink to="/settings" onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors"
                style={{ color:'var(--text)' }}
                onMouseEnter={e => e.currentTarget.style.background='var(--border)'}
                onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                <Settings size={18} /> {t('settings')}
              </NavLink>
              {!user?.is_verified && (
                <NavLink to="/get-verified" onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-brand">
                  <BadgeCheck size={18} /> {t('verifiedBadge')}
                </NavLink>
              )}
              <div className="divider-ig" />
              <button onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-3 text-sm font-medium w-full text-left"
                style={{ color:'var(--text)' }}
                onMouseEnter={e => e.currentTarget.style.background='var(--border)'}
                onMouseLeave={e => e.currentTarget.style.background='transparent'}>
                <LogOut size={18} /> {t('logout')}
              </button>
            </div>
          )}
        </div>
      </aside>

      {createOpen && <CreatePostModal onClose={() => setCreateOpen(false)} />}
    </>
  );
}

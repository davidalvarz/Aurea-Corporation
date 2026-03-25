import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { useAuthStore } from '@/contexts/authStore';
import { Users, FileText, Flag, BadgeCheck, Shield, Search, Check, X, Loader2, Ban, ToggleLeft, ToggleRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function AdminPage() {
  const { user }   = useAuthStore();
  const [tab, setTab] = useState('overview');
  const [stats, setStats]   = useState(null);
  const [users, setUsers]   = useState([]);
  const [verifs,setVerifs]  = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/admin/stats').then(({ data }) => setStats(data.data));
  }, []);

  useEffect(() => {
    if (tab === 'users') {
      setLoading(true);
      api.get(`/admin/users?search=${search}`).then(({ data }) => setUsers(data.data)).finally(() => setLoading(false));
    }
    if (tab === 'verifications') {
      api.get('/admin/verifications').then(({ data }) => setVerifs(data.data));
    }
  }, [tab, search]);

  const toggleActive = async (userId) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/toggle-active`);
      setUsers(u => u.map(usr => usr.id === userId ? { ...usr, is_active: data.data.is_active } : usr));
      toast.success(`User ${data.data.is_active ? 'activated' : 'suspended'}`);
    } catch { toast.error('Failed.'); }
  };

  const setRole = async (userId, role) => {
    try {
      const { data } = await api.patch(`/admin/users/${userId}/role`, { role });
      setUsers(u => u.map(usr => usr.id === userId ? { ...usr, role: data.data.role } : usr));
      toast.success(`Role updated to ${role}`);
    } catch { toast.error('Failed.'); }
  };

  const reviewVerif = async (requestId, action) => {
    const note = action === 'reject' ? prompt('Rejection reason (optional):') : null;
    try {
      await api.patch(`/admin/verifications/${requestId}`, { action, note });
      setVerifs(v => v.filter(r => r.id !== requestId));
      toast.success(action === 'approve' ? 'Account verified ✓' : 'Request rejected');
    } catch { toast.error('Failed.'); }
  };

  const tabs = [
    { key:'overview',       label:'Overview',      icon:Shield    },
    { key:'users',          label:'Users',         icon:Users     },
    { key:'verifications',  label:'Verifications', icon:BadgeCheck },
  ];

  return (
    <div className="min-h-dvh" style={{ background:'var(--bg)' }}>
      {/* Admin header */}
      <div className="px-6 py-4 flex items-center gap-3" style={{ background:'var(--surface)', borderBottom:'1px solid var(--border)' }}>
        <Shield size={20} className="text-brand" />
        <h1 className="font-bold text-base" style={{ color:'var(--text)' }}>Aurea Admin</h1>
        <span className="text-xs px-2 py-0.5 rounded-full bg-brand/10 text-brand font-semibold">{user?.role}</span>
        <Link to="/" className="ml-auto text-sm" style={{ color:'var(--muted)' }}>← Back to app</Link>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <div className="w-52 flex-shrink-0 p-3 space-y-0.5 hidden md:block"
             style={{ borderRight:'1px solid var(--border)', minHeight:'calc(100dvh - 57px)' }}>
          {tabs.map(({ key, label, icon:Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={clsx('w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-all')}
              style={{ background: tab===key ? 'var(--border)' : 'transparent', color:'var(--text)' }}>
              <Icon size={17} />{label}
              {key==='verifications' && verifs.length > 0 && (
                <span className="ml-auto w-5 h-5 bg-ig-red text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {verifs.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 p-6 max-w-4xl">

          {/* Overview */}
          {tab === 'overview' && stats && (
            <div>
              <h2 className="font-bold text-lg mb-4" style={{ color:'var(--text)' }}>Dashboard Overview</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[
                  { label:'Total Users',     val: stats.total_users,          icon:Users,     color:'#0095F6' },
                  { label:'Total Posts',     val: stats.total_posts,          icon:FileText,  color:'#8B5CF6' },
                  { label:'Pending Reports', val: stats.pending_reports,      icon:Flag,      color:'#ED4956' },
                  { label:'Verif. Requests', val: stats.pending_verifications,icon:BadgeCheck,color:'#F59E0B' },
                  { label:'New Users (7d)',  val: stats.new_users_7d,         icon:Users,     color:'#10B981' },
                  { label:'New Posts (7d)',  val: stats.new_posts_7d,         icon:FileText,  color:'#6366F1' },
                ].map(({ label, val, icon:Icon, color }) => (
                  <div key={label} className="rounded-xl p-5 flex items-start gap-4"
                       style={{ background:'var(--surface)', border:'1px solid var(--border)' }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                         style={{ background: color+'20' }}>
                      <Icon size={20} style={{ color }} />
                    </div>
                    <div>
                      <p className="text-2xl font-bold" style={{ color:'var(--text)' }}>{(+val).toLocaleString()}</p>
                      <p className="text-xs" style={{ color:'var(--muted)' }}>{label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Users */}
          {tab === 'users' && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <h2 className="font-bold text-lg" style={{ color:'var(--text)' }}>Users</h2>
                <div className="relative flex-1 max-w-xs">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color:'var(--muted)' }} />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    className="input-ig pl-8 rounded-lg py-2" placeholder="Search users..." />
                </div>
              </div>

              {loading ? (
                <div className="flex justify-center py-8"><Loader2 size={24} className="animate-spin text-brand" /></div>
              ) : (
                <div className="rounded-xl overflow-hidden" style={{ border:'1px solid var(--border)' }}>
                  {users.map((u, i) => (
                    <div key={u.id} className={clsx('flex items-center gap-3 px-4 py-3', i>0 && 'border-t')}
                         style={{ background:'var(--surface)', borderColor:'var(--border)' }}>
                      {u.avatar_url
                        ? <img src={u.avatar_url} className="avatar-ig w-10 h-10 flex-shrink-0" alt="" />
                        : <div className="avatar-ig w-10 h-10 flex-shrink-0" />
                      }
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-semibold" style={{ color:'var(--text)' }}>{u.username}</span>
                          {u.is_verified && <BadgeCheck size={13} className="text-brand fill-brand" />}
                          <span className={clsx('text-[10px] px-1.5 py-0.5 rounded-full font-bold',
                            u.role==='admin' ? 'bg-brand/10 text-brand' :
                            u.role==='moderator' ? 'bg-purple-100 text-purple-600' :
                            'bg-[color:var(--border)] text-[color:var(--muted)]')}>
                            {u.role}
                          </span>
                          {!u.is_active && <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-red-100 text-red-500">suspended</span>}
                        </div>
                        <p className="text-xs" style={{ color:'var(--muted)' }}>{u.email}</p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {user?.role === 'admin' && (
                          <select value={u.role} onChange={e => setRole(u.id, e.target.value)}
                            className="text-xs rounded-lg px-2 py-1 outline-none cursor-pointer"
                            style={{ background:'var(--bg)', border:'1px solid var(--border)', color:'var(--text)' }}>
                            <option value="user">user</option>
                            <option value="moderator">moderator</option>
                            <option value="admin">admin</option>
                          </select>
                        )}
                        <button onClick={() => toggleActive(u.id)}
                          className="p-1.5 rounded-lg transition-colors hover:bg-[color:var(--border)]"
                          title={u.is_active ? 'Suspend' : 'Activate'}
                          style={{ color: u.is_active ? 'var(--muted)' : 'var(--brand)' }}>
                          {u.is_active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Verifications */}
          {tab === 'verifications' && (
            <div>
              <h2 className="font-bold text-lg mb-4" style={{ color:'var(--text)' }}>Verification Requests</h2>
              {verifs.length === 0 ? (
                <div className="text-center py-10 rounded-xl" style={{ background:'var(--surface)', border:'1px solid var(--border)' }}>
                  <BadgeCheck size={32} className="mx-auto text-brand mb-2" />
                  <p className="text-sm" style={{ color:'var(--muted)' }}>No pending requests</p>
                </div>
              ) : verifs.map((vr, i) => (
                <div key={vr.id} className={clsx('p-4 rounded-xl mb-3')}
                     style={{ background:'var(--surface)', border:'1px solid var(--border)' }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {vr.avatar_url
                        ? <img src={vr.avatar_url} className="avatar-ig w-12 h-12" alt="" />
                        : <div className="avatar-ig w-12 h-12" />
                      }
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-sm" style={{ color:'var(--text)' }}>{vr.username}</p>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-brand/10 text-brand font-semibold capitalize">{vr.category}</span>
                        </div>
                        <p className="text-xs" style={{ color:'var(--muted)' }}>{vr.email} · {vr.followers_count} followers</p>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <button onClick={() => reviewVerif(vr.id,'approve')}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-brand hover:bg-brand-dark">
                        <Check size={13} /> Approve
                      </button>
                      <button onClick={() => reviewVerif(vr.id,'reject')}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[color:var(--border)] hover:bg-red-100 hover:text-ig-red transition-colors"
                        style={{ color:'var(--text)' }}>
                        <X size={13} /> Reject
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 p-3 rounded-lg text-sm" style={{ background:'var(--bg)', color:'var(--text)' }}>
                    {vr.reason}
                  </div>
                  <p className="text-xs mt-2" style={{ color:'var(--muted)' }}>
                    Submitted {formatDistanceToNow(new Date(vr.created_at), { addSuffix:true })}
                  </p>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

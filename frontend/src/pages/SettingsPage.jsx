import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/contexts/authStore';
import { useTheme } from '@/contexts/ThemeContext';
import { useLang } from '@/contexts/LanguageContext';
import { languages } from '@/i18n';
import { useDropzone } from 'react-dropzone';
import api from '@/api/axios';
import toast from 'react-hot-toast';
import { Loader2, Camera, Sun, Moon, BadgeCheck, Lock, Bell, User, LogOut, ChevronRight, Globe } from 'lucide-react';

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuthStore();
  const { theme, setTheme }          = useTheme();
  const { t, lang, changeLanguage }  = useLang();
  const navigate   = useNavigate();
  const [section,  setSection]  = useState('account');
  const [loading,  setLoading]  = useState(false);
  const [form, setForm] = useState({
    full_name:  user?.full_name || '',
    bio:        user?.bio || '',
    website:    user?.website || '',
    is_private: user?.is_private || false,
  });

  const update = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSave = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.patch('/users/me/profile', form);
      updateUser(data.data);
      toast.success('Saved!');
    } catch(err) { toast.error(err.response?.data?.message || 'Failed.'); }
    finally { setLoading(false); }
  };

  const { getRootProps, getInputProps } = useDropzone({
    accept:{'image/*':[]}, maxFiles:1,
    onDrop: async ([file]) => {
      const fd = new FormData();
      fd.append('avatar', file);
      try {
        const { data } = await api.patch('/users/me/avatar', fd, { headers:{ 'Content-Type':'multipart/form-data' } });
        updateUser({ avatar_url: data.data.avatar_url });
        toast.success('Photo updated!');
      } catch { toast.error('Upload failed.'); }
    },
  });

  const handleLogout = async () => { await logout(); navigate('/login'); };

  const sections = [
    { key:'account',       label:t('editProfile'),     icon:User      },
    { key:'theme',         label:t('appearance'),       icon:Sun       },
    { key:'language',      label:t('language'),         icon:Globe     },
    { key:'privacy',       label:t('privacy'),          icon:Lock      },
    { key:'verification',  label:t('verifiedBadge'),    icon:BadgeCheck},
  ];

  return (
    <div style={{ minHeight:'100dvh', background:'var(--bg)' }}>
      {/* Header */}
      <div className="px-4 pt-4 pb-3 flex-shrink-0"
           style={{ borderBottom:'1px solid var(--border)', background:'var(--surface)' }}>
        <h1 className="font-bold text-base" style={{ color:'var(--text)' }}>{t('settings')}</h1>
      </div>

      <div className="flex">
        {/* Desktop left menu */}
        <div className="w-[200px] flex-shrink-0 hidden md:block p-3 space-y-0.5"
             style={{ borderRight:'1px solid var(--border)', minHeight:'calc(100dvh - 57px)' }}>
          {sections.map(({ key, label, icon:Icon }) => (
            <button key={key} onClick={() => setSection(key)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left transition-all"
              style={{ background: section===key ? 'var(--border)' : 'transparent', color:'var(--text)' }}>
              <Icon size={17} strokeWidth={1.5}/>{label}
            </button>
          ))}
          <div className="divider-ig my-2" />
          <button onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left text-ig-red transition-all hover:bg-red-50">
            <LogOut size={17}/>{t('logout')}
          </button>
        </div>

        {/* Mobile accordion */}
        <div className="md:hidden w-full">
          {sections.map(({ key, label, icon:Icon }) => (
            <div key={key} style={{ borderBottom:'1px solid var(--border)' }}>
              <button onClick={() => setSection(section===key?'':key)}
                className="w-full flex items-center justify-between px-4 py-3.5"
                style={{ color:'var(--text)' }}>
                <div className="flex items-center gap-3 text-sm font-medium">
                  <Icon size={18}/>{label}
                </div>
                <ChevronRight size={16} style={{ transform: section===key ? 'rotate(90deg)' : 'none', transition:'transform 0.2s' }}/>
              </button>
              {section === key && (
                <div className="px-4 pb-4" style={{ background:'var(--bg)' }}>
                  <SectionContent section={key} form={form} update={update} loading={loading}
                    handleSave={handleSave} getRootProps={getRootProps} getInputProps={getInputProps}
                    user={user} theme={theme} setTheme={setTheme} lang={lang}
                    changeLanguage={changeLanguage} t={t} setForm={setForm} />
                </div>
              )}
            </div>
          ))}
          <div className="p-4">
            <button onClick={handleLogout} className="w-full text-left text-sm font-medium text-ig-red py-2">
              {t('logout')}
            </button>
          </div>
        </div>

        {/* Desktop right content */}
        <div className="flex-1 p-6 max-w-md hidden md:block">
          <SectionContent section={section} form={form} update={update} loading={loading}
            handleSave={handleSave} getRootProps={getRootProps} getInputProps={getInputProps}
            user={user} theme={theme} setTheme={setTheme} lang={lang}
            changeLanguage={changeLanguage} t={t} setForm={setForm} />
        </div>
      </div>
    </div>
  );
}

function SectionContent({ section, form, update, loading, handleSave, getRootProps, getInputProps, user, theme, setTheme, lang, changeLanguage, t, setForm }) {
  if (section === 'account') return (
    <form onSubmit={handleSave} className="space-y-4 pt-2">
      <div {...getRootProps()} className="flex items-center gap-4 cursor-pointer group">
        <input {...getInputProps()} />
        <div className="relative flex-shrink-0">
          {user?.avatar_url
            ? <img src={user.avatar_url} className="avatar-ig w-14 h-14" alt=""/>
            : <div className="avatar-ig w-14 h-14"/>
          }
          <div className="absolute inset-0 rounded-full bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera size={16} className="text-white"/>
          </div>
        </div>
        <div>
          <p className="font-semibold text-sm" style={{ color:'var(--text)' }}>{user?.username}</p>
          <p className="text-sm font-semibold text-brand">{t('changePhoto')}</p>
        </div>
      </div>

      {[
        { k:'full_name', label:t('name'),    type:'text' },
        { k:'website',   label:t('website'), type:'url'  },
      ].map(({ k, label, type }) => (
        <div key={k}>
          <label className="block text-xs font-semibold mb-1" style={{ color:'var(--text)' }}>{label}</label>
          <input type={type} value={form[k]} onChange={update(k)} className="input-ig"/>
        </div>
      ))}
      <div>
        <label className="block text-xs font-semibold mb-1" style={{ color:'var(--text)' }}>{t('bio')}</label>
        <textarea value={form.bio} onChange={update('bio')} rows={3} maxLength={150}
          className="input-ig resize-none"/>
        <p className="text-xs text-right mt-0.5" style={{ color:'var(--muted)' }}>{150-form.bio.length}</p>
      </div>
      <button type="submit" disabled={loading} className="btn-brand w-full flex items-center justify-center gap-2">
        {loading && <Loader2 size={14} className="animate-spin"/>}{t('saveChanges')}
      </button>
    </form>
  );

  if (section === 'theme') return (
    <div className="space-y-4 pt-2">
      <p className="text-sm" style={{ color:'var(--muted)' }}>Choose how Aurea looks to you.</p>
      <div className="grid grid-cols-2 gap-3">
        {[
          { val:'light', icon:Sun,  label:t('light') },
          { val:'dark',  icon:Moon, label:t('dark')  },
        ].map(({ val, icon:Icon, label }) => (
          <button key={val} onClick={() => setTheme(val)}
            className="flex flex-col items-center gap-3 p-5 rounded-xl border-2 transition-all"
            style={{
              background: val==='dark' ? '#1a1a1a' : '#FFFFFF',
              borderColor: theme===val ? '#0095F6' : 'var(--border)',
            }}>
            <Icon size={24} color={val==='dark'?'#F5F5F5':'#262626'}/>
            <span className="text-sm font-semibold" style={{ color: val==='dark'?'#F5F5F5':'#262626' }}>{label}</span>
            {theme===val && <div className="w-2 h-2 rounded-full bg-brand"/>}
          </button>
        ))}
      </div>
    </div>
  );

  if (section === 'language') return (
    <div className="space-y-3 pt-2">
      <p className="text-sm" style={{ color:'var(--muted)' }}>Select your preferred language.</p>
      {languages.map(l => (
        <button key={l.code} onClick={() => changeLanguage(l.code)}
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 transition-all"
          style={{
            background: 'var(--surface)',
            borderColor: lang===l.code ? '#0095F6' : 'var(--border)',
          }}>
          <div className="flex items-center gap-3">
            <span className="text-xl">{l.flag}</span>
            <span className="font-medium text-sm" style={{ color:'var(--text)' }}>{l.label}</span>
          </div>
          {lang===l.code && <div className="w-2 h-2 rounded-full bg-brand"/>}
        </button>
      ))}
    </div>
  );

  if (section === 'privacy') return (
    <div className="space-y-4 pt-2">
      <div className="rounded-xl overflow-hidden" style={{ border:'1px solid var(--border)' }}>
        <label className="flex items-center justify-between p-4 cursor-pointer" style={{ background:'var(--surface)' }}>
          <div>
            <p className="text-sm font-semibold" style={{ color:'var(--text)' }}>{t('privateAccount')}</p>
            <p className="text-xs mt-0.5" style={{ color:'var(--muted)' }}>{t('privateAccountDesc')}</p>
          </div>
          <input type="checkbox" checked={form.is_private}
            onChange={e => setForm(p => ({ ...p, is_private: e.target.checked }))}
            className="accent-brand w-4 h-4"/>
        </label>
      </div>
      <button onClick={handleSave} className="btn-brand w-full">{t('saveChanges')}</button>
    </div>
  );

  if (section === 'verification') return (
    user?.is_verified ? (
      <div className="text-center py-8 space-y-3">
        <BadgeCheck size={48} className="mx-auto text-brand fill-brand"/>
        <p className="font-bold text-base" style={{ color:'var(--text)' }}>{t('accountVerified')}</p>
      </div>
    ) : (
      <div className="pt-2">
        <p className="text-sm mb-4" style={{ color:'var(--muted)' }}>
          Request the blue verified badge to confirm your authenticity.
        </p>
        <Link to="/get-verified" className="btn-brand block text-center w-full">{t('requestVerification')}</Link>
      </div>
    )
  );

  return null;
}

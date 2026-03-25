import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/contexts/authStore';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: '', password: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login(form.identifier, form.password);
    if (result.success) navigate('/');
    else toast.error(result.message);
  };

  return (
    <div className="card-ig px-10 py-8 flex flex-col items-center">
      {/* Logo */}
      <h1 className="text-[28px] font-bold tracking-[-0.5px] text-ig-text mb-7 mt-2"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
        Aurea
      </h1>

      <form onSubmit={handleSubmit} className="w-full space-y-2">
        <input
          type="text"
          value={form.identifier}
          onChange={e => setForm(p => ({ ...p, identifier: e.target.value }))}
          className="input-ig"
          placeholder="Phone number, username, or email"
          required autoComplete="username"
        />
        <input
          type="password"
          value={form.password}
          onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
          className="input-ig"
          placeholder="Password"
          required autoComplete="current-password"
        />
        <button type="submit" disabled={isLoading || !form.identifier || !form.password}
          className="btn-brand w-full mt-1 flex items-center justify-center gap-2">
          {isLoading ? <><Loader2 size={14} className="animate-spin" />Logging in…</> : 'Log in'}
        </button>
      </form>

      {/* Divider */}
      <div className="flex items-center gap-4 w-full my-4">
        <div className="flex-1 h-px bg-ig-border" />
        <span className="text-xs font-semibold text-ig-muted tracking-wider">OR</span>
        <div className="flex-1 h-px bg-ig-border" />
      </div>

      <Link to="/forgot-password" className="text-xs font-medium text-ig-link hover:text-ig-link/80 mt-1">
        Forgot password?
      </Link>
    </div>
  );
}

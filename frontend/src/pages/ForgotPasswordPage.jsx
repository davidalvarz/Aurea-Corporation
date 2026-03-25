import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/api/axios';
import { Loader2, Lock } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent]     = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try { await api.post('/auth/forgot-password', { email }); }
    catch { } finally { setLoading(false); setSent(true); }
  };

  return (
    <div className="card-ig px-10 py-8 flex flex-col items-center text-center">
      <div className="w-16 h-16 rounded-full border-2 border-ig-text flex items-center justify-center mb-4">
        <Lock size={24} />
      </div>
      <h2 className="font-bold text-base mb-1">Trouble logging in?</h2>
      <p className="text-ig-muted text-sm mb-5">Enter your email and we'll send you a link to get back into your account.</p>

      {!sent ? (
        <form onSubmit={handleSubmit} className="w-full space-y-2">
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            className="input-ig" placeholder="Email" required />
          <button type="submit" disabled={loading} className="btn-brand w-full flex items-center justify-center gap-2">
            {loading ? <Loader2 size={14} className="animate-spin" /> : null} Send login link
          </button>
        </form>
      ) : (
        <p className="text-sm text-brand font-medium">Link sent! Check your inbox.</p>
      )}

      <div className="flex items-center gap-4 w-full my-5">
        <div className="flex-1 h-px bg-ig-border" />
        <span className="text-xs font-semibold text-ig-muted">OR</span>
        <div className="flex-1 h-px bg-ig-border" />
      </div>

      <Link to="/register" className="text-sm font-bold text-ig-text">Create new account</Link>
      <Link to="/login" className="text-sm text-ig-muted mt-4 hover:text-ig-text">Back to login</Link>
    </div>
  );
}

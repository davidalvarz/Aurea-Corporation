// ============================================================
//  VerifyEmailPage.jsx
// ============================================================
import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import api from '@/api/axios';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

export function VerifyEmailPage() {
  const [params]  = useSearchParams();
  const [status, setStatus] = useState('loading'); // loading | success | error

  useEffect(() => {
    const token = params.get('token');
    if (!token) { setStatus('error'); return; }

    api.post('/auth/verify-email', { token })
      .then(() => setStatus('success'))
      .catch(() => setStatus('error'));
  }, []);

  return (
    <div className="animate-fade-in text-center space-y-4">
      {status === 'loading' && (
        <>
          <Loader2 size={40} className="animate-spin text-gold mx-auto" />
          <p className="font-sans text-ink/60">Verifying your email…</p>
        </>
      )}
      {status === 'success' && (
        <>
          <CheckCircle size={40} className="text-green-500 mx-auto" />
          <h2 className="font-serif text-2xl">Email verified!</h2>
          <p className="text-sm text-ink/50 font-sans">Your account is now active.</p>
          <Link to="/login" className="btn-primary inline-block mt-2">Sign In</Link>
        </>
      )}
      {status === 'error' && (
        <>
          <XCircle size={40} className="text-red-500 mx-auto" />
          <h2 className="font-serif text-2xl">Link invalid or expired</h2>
          <p className="text-sm text-ink/50 font-sans">Request a new verification email from the login page.</p>
          <Link to="/login" className="btn-outline inline-block mt-2">Back to Login</Link>
        </>
      )}
    </div>
  );
}

export default VerifyEmailPage;

// ============================================================
//  ForgotPasswordPage.jsx — exported separately below
// ============================================================
export function ForgotPasswordPageComponent() {
  const [email,   setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch { setSent(true); /* always show success */ } finally {
      setLoading(false);
    }
  };

  if (sent) return (
    <div className="animate-fade-in text-center space-y-4">
      <CheckCircle size={40} className="text-gold mx-auto" />
      <h2 className="font-serif text-2xl">Check your inbox</h2>
      <p className="text-sm text-ink/50 font-sans">
        If <strong>{email}</strong> is registered, a reset link has been sent.
      </p>
      <Link to="/login" className="btn-ghost inline-block">Back to Login</Link>
    </div>
  );

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h2 className="font-serif text-3xl text-ink mb-2">Reset password</h2>
        <p className="font-sans text-sm text-ink/50">Enter your email to receive a reset link</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-sans font-medium text-ink/60 mb-1.5 tracking-wide uppercase">Email</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            className="input-field" placeholder="you@example.com" required />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? <><Loader2 size={15} className="animate-spin" /> Sending…</> : 'Send Reset Link'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm font-sans text-ink/50">
        <Link to="/login" className="text-ink hover:text-gold transition-colors">Back to Login</Link>
      </p>
    </div>
  );
}

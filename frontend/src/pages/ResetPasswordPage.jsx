import { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import api from '@/api/axios';
import { Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate  = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm,  setConfirm]  = useState('');
  const [showPass, setShowPass]  = useState(false);
  const [loading,  setLoading]   = useState(false);
  const [done,     setDone]      = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) { toast.error('Passwords do not match.'); return; }
    if (password.length < 8)  { toast.error('Password must be at least 8 characters.'); return; }
    setLoading(true);
    try {
      const token = params.get('token');
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed.');
    } finally {
      setLoading(false);
    }
  };

  if (done) return (
    <div className="animate-fade-in text-center space-y-4">
      <CheckCircle size={40} className="text-green-500 mx-auto" />
      <h2 className="font-serif text-2xl">Password updated!</h2>
      <p className="text-sm text-ink/50 font-sans">You can now sign in with your new password.</p>
      <button onClick={() => navigate('/login')} className="btn-primary">Sign In</button>
    </div>
  );

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h2 className="font-serif text-3xl text-ink mb-2">New password</h2>
        <p className="font-sans text-sm text-ink/50">Choose a strong password</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        {[
          { label:'New Password',     val: password, set: setPassword },
          { label:'Confirm Password', val: confirm,  set: setConfirm  },
        ].map(({ label, val, set }) => (
          <div key={label}>
            <label className="block text-xs font-sans font-medium text-ink/60 mb-1.5 tracking-wide uppercase">{label}</label>
            <div className="relative">
              <input type={showPass ? 'text' : 'password'} value={val}
                onChange={e => set(e.target.value)} className="input-field pr-10"
                placeholder="••••••••" required />
              <button type="button" onClick={() => setShowPass(p => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/40 hover:text-ink">
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
        ))}
        <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? <><Loader2 size={15} className="animate-spin" /> Resetting…</> : 'Reset Password'}
        </button>
      </form>
    </div>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '@/api/axios';
import { Loader2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const navigate  = useNavigate();
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);
  const [form, setForm] = useState({ full_name:'', email:'', username:'', password:'' });
  const update = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/register', form);
      setDone(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed.');
    } finally { setLoading(false); }
  };

  if (done) return (
    <div className="card-ig px-10 py-10 flex flex-col items-center text-center space-y-3">
      <CheckCircle size={44} className="text-brand" />
      <h2 className="font-bold text-base">Check your email</h2>
      <p className="text-sm text-ig-muted">We sent a link to <strong className="text-ig-text">{form.email}</strong></p>
      <button onClick={() => navigate('/login')} className="btn-brand mt-2">Back to Login</button>
    </div>
  );

  return (
    <>
      <div className="card-ig px-10 py-8 flex flex-col items-center">
        <h1 className="text-[28px] font-bold tracking-[-0.5px] text-ig-text mb-2">Aurea</h1>
        <p className="text-ig-muted font-semibold text-center text-sm mb-5 leading-tight">
          Sign up to see photos and videos<br/>from your friends.
        </p>

        <form onSubmit={handleSubmit} className="w-full space-y-2">
          <input type="email"  value={form.email}     onChange={update('email')}     className="input-ig" placeholder="Mobile number or email" required />
          <input type="text"   value={form.full_name} onChange={update('full_name')} className="input-ig" placeholder="Full name" required />
          <input type="text"   value={form.username}  onChange={update('username')}  className="input-ig" placeholder="Username" required />
          <input type="password" value={form.password} onChange={update('password')} className="input-ig" placeholder="Password" required />

          <p className="text-[11px] text-ig-muted text-center leading-tight pt-1">
            By signing up, you agree to our <span className="font-semibold text-ig-text">Terms</span>,{' '}
            <span className="font-semibold text-ig-text">Privacy Policy</span> and{' '}
            <span className="font-semibold text-ig-text">Cookies Policy</span>.
          </p>

          <button type="submit" disabled={loading} className="btn-brand w-full flex items-center justify-center gap-2">
            {loading ? <><Loader2 size={14} className="animate-spin" />Signing up…</> : 'Sign up'}
          </button>
        </form>
      </div>

      <div className="card-ig p-4 text-center text-sm">
        Have an account? <Link to="/login" className="text-brand font-semibold">Log in</Link>
      </div>
    </>
  );
}

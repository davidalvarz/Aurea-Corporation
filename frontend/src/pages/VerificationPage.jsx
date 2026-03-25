import { useState } from 'react';
import api from '@/api/axios';
import toast from 'react-hot-toast';
import { BadgeCheck, Loader2, CheckCircle } from 'lucide-react';

const CATEGORIES = [
  { val: 'public_figure', label: 'Public Figure / Celebrity' },
  { val: 'journalist',    label: 'Journalist / Media' },
  { val: 'brand',         label: 'Brand / Business' },
  { val: 'creator',       label: 'Content Creator' },
  { val: 'other',         label: 'Other' },
];

export default function VerificationPage() {
  const [form, setForm] = useState({ category: '', reason: '' });
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.category || !form.reason.trim()) { toast.error('Please fill all fields.'); return; }
    setLoading(true);
    try {
      await api.post('/verification/request', form);
      setDone(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    } finally { setLoading(false); }
  };

  if (done) return (
    <div className="card p-10 text-center space-y-3">
      <CheckCircle size={36} className="text-gold mx-auto" />
      <h2 className="font-serif text-2xl">Request submitted</h2>
      <p className="text-sm text-ink/50 font-sans">We'll review your request and notify you by email. This typically takes 3–5 business days.</p>
    </div>
  );

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <h1 className="font-serif text-2xl text-ink">Get Verified</h1>
          <BadgeCheck size={22} className="text-gold fill-gold" />
        </div>
        <div className="w-8 h-0.5 bg-gold mt-2" />
        <p className="font-sans text-sm text-ink/50 mt-3">
          The verified badge confirms that this account is the authentic presence of the person or brand it represents.
        </p>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-sans font-medium text-ink/60 mb-1.5 tracking-wide uppercase">Category</label>
            <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
              className="input-field" required>
              <option value="">Select a category</option>
              {CATEGORIES.map(c => <option key={c.val} value={c.val}>{c.label}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-sans font-medium text-ink/60 mb-1.5 tracking-wide uppercase">
              Why should your account be verified?
            </label>
            <textarea value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))}
              rows={5} maxLength={1000} required
              className="input-field resize-none"
              placeholder="Provide links to news articles, your official website, or other documentation that confirms your identity or brand…" />
          </div>

          <div className="bg-gold/5 border border-gold/20 rounded-sm p-4">
            <p className="font-sans text-xs text-ink/60 leading-relaxed">
              <strong className="text-ink">Note:</strong> Verified accounts must comply with Aurea's community guidelines and terms of service. False information may result in account suspension.
            </p>
          </div>

          <button type="submit" disabled={loading} className="btn-gold w-full flex items-center justify-center gap-2">
            {loading ? <><Loader2 size={14} className="animate-spin" />Submitting…</> : 'Submit Request'}
          </button>
        </form>
      </div>
    </div>
  );
}

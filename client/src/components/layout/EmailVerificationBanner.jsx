import { useState } from 'react';
import { MailWarning, X } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function EmailVerificationBanner() {
  const { user, refresh } = useAuth();
  const [dismissed, setDismissed] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');

  if (!user || user.emailVerified || dismissed) return null;

  async function resend() {
    setSending(true);
    setMessage('');
    try {
      await api.post('/auth/resend-verification');
      setMessage('Verification email resent. Check your inbox and spam.');
      refresh().catch(() => {});
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="border-b border-[#E8D9A8] bg-[#FFF8E5]">
      <div className="container-page flex flex-wrap items-center gap-3 py-2.5 text-xs leading-5 text-[#6B5300]">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <MailWarning size={14} /> Confirm Your Email
        </span>
        <span className="min-w-0 flex-1 text-[#6B5300]/85">
          {message ||
            `We have sent a link to ${user.email}. Verified members receive a Trust Badge on their profile and listings.`}
        </span>
        <button
          type="button"
          onClick={resend}
          disabled={sending}
          className="rounded-full border border-[#D8C078] px-3 py-1 font-semibold transition hover:bg-[#F6E9BE] disabled:opacity-60"
        >
          {sending ? 'Sending…' : 'Resend Link'}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-[#F6E9BE]"
          aria-label="Close email confirmation reminder"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
}

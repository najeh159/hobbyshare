import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { buttonClass } from '../components/ui/Button.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const { user, refresh } = useAuth();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState('checking');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('This verification link is missing its token. Request a new email from your dashboard.');
      return undefined;
    }

    let active = true;
    api
      .post('/auth/verify-email', { token })
      .then((data) => {
        if (!active) return;
        setStatus('success');
        setMessage(data.message || 'Email verified.');
        if (user) refresh().catch(() => {});
      })
      .catch((error) => {
        if (!active) return;
        setStatus('error');
        setMessage(error.message);
      });

    return () => {
      active = false;
    };
    // The token is the only input; user identity is intentionally not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <AuthLayout
      eyebrow="Email verification"
      title="One click, and you’re trusted."
      subtitle="Verified members get a badge on their profile and listings, which helps renters feel confident."
      image="https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1000&q=80"
      footer={
        <>
          Need a new link?{' '}
          <Link to="/dashboard?tab=settings" className="font-semibold text-ink underline-offset-4 hover:underline">
            Open your settings
          </Link>
        </>
      }
    >
      <div className="rounded-3xl border border-line bg-bone/40 p-6 text-center">
        {status === 'checking' && (
          <>
            <Loader2 size={28} className="mx-auto animate-spin text-muted" />
            <p className="mt-3 text-sm text-muted">Checking your verification link…</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 size={32} className="mx-auto text-lime" />
            <h2 className="mt-3 font-display text-xl font-semibold">Email verified</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{message}</p>
            <Link
              to={user ? '/dashboard' : '/login'}
              className={buttonClass('dark', 'md', 'mt-5')}
            >
              {user ? 'Go to dashboard' : 'Log in'}
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <AlertCircle size={32} className="mx-auto text-danger" />
            <h2 className="mt-3 font-display text-xl font-semibold">Link not valid</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{message}</p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <Link to={user ? '/dashboard?tab=settings' : '/login'} className={buttonClass('dark', 'md')}>
                {user ? 'Resend from settings' : 'Log in'}
              </Link>
              <Link to="/" className={buttonClass('outline', 'md')}>
                Back home
              </Link>
            </div>
          </>
        )}
      </div>
    </AuthLayout>
  );
}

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
      setMessage('رابط التأكيد ناقص. اطلب إيميل جديد من لوحتك.');
      return undefined;
    }

    let active = true;
    api
      .post('/auth/verify-email', { token })
      .then((data) => {
        if (!active) return;
        setStatus('success');
        setMessage(data.message || 'الإيميل تأكّد.');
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
      eyebrow="تأكيد الإيميل"
      title="كليك وحدة، وتولّي موثوق."
      subtitle="الأعضاء المؤكّدين ياخذو علامة في بروفايلهم وإعلاناتهم، وهذا يعاون المستأجرين يثقو."
      image="https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1000&q=80"
      footer={
        <>
          تحتاج رابط جديد؟{' '}
          <Link to="/dashboard?tab=settings" className="font-semibold text-ink underline-offset-4 hover:underline">
            افتح إعداداتك
          </Link>
        </>
      }
    >
      <div className="rounded-3xl border border-line bg-bone/40 p-6 text-center">
        {status === 'checking' && (
          <>
            <Loader2 size={28} className="mx-auto animate-spin text-muted" />
            <p className="mt-3 text-sm text-muted">نتأكد من رابط التأكيد…</p>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle2 size={32} className="mx-auto text-lime" />
            <h2 className="mt-3 font-display text-xl font-semibold">الإيميل تأكّد</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{message}</p>
            <Link
              to={user ? '/dashboard' : '/login'}
              className={buttonClass('dark', 'md', 'mt-5')}
            >
              {user ? 'امشي للوحة' : 'دخول'}
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <AlertCircle size={32} className="mx-auto text-danger" />
            <h2 className="mt-3 font-display text-xl font-semibold">الرابط ما يخدمش</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{message}</p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <Link to={user ? '/dashboard?tab=settings' : '/login'} className={buttonClass('dark', 'md')}>
                {user ? 'عاود الإرسال من الإعدادات' : 'دخول'}
              </Link>
              <Link to="/" className={buttonClass('outline', 'md')}>
                رجّع للرئيسية
              </Link>
            </div>
          </>
        )}
      </div>
    </AuthLayout>
  );
}

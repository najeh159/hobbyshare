import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import Button, { buttonClass } from '../components/ui/Button.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const { logout } = useAuth();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!token) {
      setError('رابط التغيير ناقص. اطلب إيميل جديد.');
      return;
    }
    if (password.length < 8) {
      setError('استعمل 8 حروف على الأقل.');
      return;
    }
    if (password !== confirm) {
      setError('كلمتين السر ما يتطابقوش.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      // The API invalidated every existing session, including this browser's.
      await logout().catch(() => {});
      setDone(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="اختار كلمة سر جديدة"
      title="ارجع لحسابك."
      subtitle="اختار حاجة 8 حروف على الأقل. كل الجلسات الموجودة تتسدّ."
      image="https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1000&q=80"
      footer={
        <>
          تحتاج رابط جديد؟{' '}
          <Link to="/forgot-password" className="font-semibold text-ink underline-offset-4 hover:underline">
            اطلب واحد آخر
          </Link>
        </>
      }
    >
      {done ? (
        <div className="rounded-3xl border border-line bg-bone/40 p-6 text-center">
          <CheckCircle2 size={32} className="mx-auto text-lime" />
          <h2 className="mt-3 font-display text-xl font-semibold">كلمة السر تبدّلت</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            تنجم توّا تدخل بكلمة السر الجديدة. الجلسات القديمة تسدّت.
          </p>
          <Link to="/login" className={buttonClass('dark', 'md', 'mt-5')}>
            دخول
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {error && (
            <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              {error}
            </p>
          )}

          <Field label="كلمة سر جديدة" htmlFor="reset-password" hint="8 حروف على الأقل." required>
            <div className="relative">
              <Input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setError('');
                }}
                placeholder="اختار كلمة سر جديدة"
                className="pe-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute end-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-bone hover:text-ink"
                aria-label={showPassword ? 'خبّي كلمة السر' : 'ورّي كلمة السر'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>

          <Field label="أكّد كلمة السر" htmlFor="reset-confirm" required>
            <Input
              id="reset-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
                setError('');
              }}
              placeholder="عاود كلمة السر الجديدة"
            />
          </Field>

          <Button type="submit" size="lg" className="w-full" loading={submitting}>
            بدّل كلمة السر
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

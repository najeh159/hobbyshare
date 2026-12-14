import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Sparkles } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const DEMO_EMAIL = 'demo@hobbyshare.eu';
const DEMO_PASSWORD = 'password123';
// The seeded demo accounts do not exist on a production deployment, so only
// advertise them in development (or when explicitly opted in).
const SHOW_DEMO = import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO === 'true';

export default function Login() {
  const { user, loading, login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  if (!loading && user) return <Navigate to={redirectTo} replace />;

  async function handleLogin(event) {
    event.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('اكتب إيميل صحيح.');
      return;
    }
    if (!password) {
      setError('اكتب كلمة السر.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      toast.success('مرحبا بيك.');
      navigate(redirectTo, { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    setError('');
    setDemoLoading(true);
    try {
      await login(DEMO_EMAIL, DEMO_PASSWORD);
      toast.success('دخلت بحساب التجربة.');
      navigate('/dashboard', { replace: true });
    } catch (demoError) {
      setError(demoError.message);
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="مرحبا بيك"
      title="نراك على خير."
      subtitle="دخول باش تدبّر إعلاناتك، طلبات الكراء والتواريخ."
      image="https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1000&q=80"
      footer={
        <>
          جديد في HobbyShare؟{' '}
          <Link to="/signup" className="font-semibold text-ink underline-offset-4 hover:underline">
            اعمل حساب
          </Link>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-5" noValidate>
        {error && (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
            {error}
          </p>
        )}

        <Field label="الإيميل" htmlFor="login-email" required>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError('');
            }}
            placeholder="enta@example.com"
          />
        </Field>

        <Field label="كلمة السر" htmlFor="login-password" required>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError('');
              }}
              placeholder="كلمة السر متاعك"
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
        <div className="-mt-2 text-start">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-muted underline-offset-4 transition hover:text-ink hover:underline"
          >
            نسيت كلمة السر؟
          </Link>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          دخول
        </Button>
      </form>

      {SHOW_DEMO && (
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-bone/60 p-4">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime-soft">
              <Sparkles size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold">جرّب حساب التجربة</p>
              <p className="mt-1 break-all text-[11px] leading-5 text-muted">
                {DEMO_EMAIL} · {DEMO_PASSWORD}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2.5"
                loading={demoLoading}
                onClick={handleDemoLogin}
              >
                دخول بحساب مايا
              </Button>
            </div>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}

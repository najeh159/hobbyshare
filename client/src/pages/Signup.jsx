import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Info } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { Field, Input, Select } from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { COUNTRIES } from '../lib/constants.js';

export default function Signup() {
  const { user, loading, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    city: '',
    countryCode: '',
    phone: '',
    agree: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to={redirectTo} replace />;

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = 'اكتب اسمك.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = 'اكتب إيميل صحيح.';
    if (form.password.length < 8) nextErrors.password = 'استعمل 8 حروف على الأقل.';
    if (form.city.trim().length < 2) nextErrors.city = 'اكتب مدينتك.';
    if (!form.countryCode) nextErrors.countryCode = 'اختار البلاد.';
    if (!form.agree) nextErrors.agree = 'لازم عندك 18 سنة ولا أكثر وتقبل السياسات باش تكمّل.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      const result = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        location: {
          city: form.city.trim(),
          countryCode: form.countryCode,
        },
      });
      toast.success(
        result?.verificationSent
          ? 'الحساب تعمل. شوف الإيميل باش تأكّدو.'
          : 'الحساب تعمل. مرحبا بيك في HobbyShare.'
      );
      navigate(redirectTo, { replace: true });
    } catch (signupError) {
      const mapped = {};
      (signupError.errors || []).forEach((item) => {
        mapped[item.path.split('.').pop()] = item.message;
      });
      setErrors(mapped);
      setError(signupError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="انضم للمجتمع"
      title="ابدا تكرّي. ولا ابدا تربح."
      subtitle="اعمل حساب مجاني باش تكرّي حوايج قريبة، تنشر إعلاناتك وتدبّر كل طلب في بلاصة وحدة."
      image="https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1000&q=80"
      footer={
        <>
          عندك حساب من قبل؟{' '}
          <Link to="/login" className="font-semibold text-ink underline-offset-4 hover:underline">
            دخول
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
            {error}
          </p>
        )}

        <Field label="الاسم الكامل" htmlFor="signup-name" error={errors.name} required>
          <Input
            id="signup-name"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            placeholder="أحمد بن علي"
            autoComplete="name"
          />
        </Field>

        <Field label="الإيميل" htmlFor="signup-email" error={errors.email} required>
          <Input
            id="signup-email"
            type="email"
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            placeholder="enta@example.com"
            autoComplete="email"
          />
        </Field>

        <Field
          label="كلمة السر"
          htmlFor="signup-password"
          error={errors.password}
          hint="8 حروف على الأقل."
          required
        >
          <div className="relative">
            <Input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
              placeholder="اختار كلمة سر"
              autoComplete="new-password"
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

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="البلاد" htmlFor="signup-country" error={errors.countryCode} required>
            <Select
              id="signup-country"
              value={form.countryCode}
              onChange={(event) => update('countryCode', event.target.value)}
            >
              <option value="">اختار البلاد</option>
              {COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.flag} {country.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="المدينة" htmlFor="signup-city" error={errors.city} required>
            <Input
              id="signup-city"
              value={form.city}
              onChange={(event) => update('city', event.target.value)}
              placeholder="جربة"
              autoComplete="address-level2"
            />
          </Field>
        </div>

        <Field
          label="التليفون (اختياري)"
          htmlFor="signup-phone"
          error={errors.phone}
          hint="الصيغة الدولية، مثال: +216 20 123 456."
        >
          <Input
            id="signup-phone"
            type="tel"
            value={form.phone}
            onChange={(event) => update('phone', event.target.value)}
            placeholder="+216 20 123 456"
            autoComplete="tel"
          />
        </Field>

        <label className="flex items-start gap-3 rounded-2xl bg-bone/60 px-3 py-3 text-xs leading-5 text-muted">
          <input
            type="checkbox"
            checked={form.agree}
            onChange={(event) => update('agree', event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-ink"
          />
          <span>
            عمري 18 ولا أكثر ونقبل{' '}
            <Link to="/terms" className="font-medium text-ink underline underline-offset-2">
              شروط الاستعمال
            </Link>
            ,{' '}
            <Link to="/privacy" className="font-medium text-ink underline underline-offset-2">
              سياسة الخصوصية
            </Link>{' '}
            and{' '}
            <Link to="/cookies" className="font-medium text-ink underline underline-offset-2">
              سياسة الكوكيز
            </Link>
            .
          </span>
        </label>
        {errors.agree && <p className="text-xs font-medium text-danger">{errors.agree}</p>}

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          اعمل حساب مجاني
        </Button>

        <p className="flex items-start gap-1.5 text-[11px] leading-4 text-muted">
          <Info size={13} className="mt-0.5 shrink-0" />
          HobbyShare للكبار. عمرك ما تشارك كلمات السر، معلومات البطاقة ولا وثائق الهوية في
          الإعلانات ولا الرسائل.
        </p>
      </form>
    </AuthLayout>
  );
}

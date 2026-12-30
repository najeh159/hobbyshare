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
    if (form.name.trim().length < 2) nextErrors.name = 'Please enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = 'Please enter a valid email.';
    if (form.password.length < 8) nextErrors.password = 'Password must be at least 8 characters.';
    if (form.city.trim().length < 2) nextErrors.city = 'Please enter your city.';
    if (!form.countryCode) nextErrors.countryCode = 'Please select your country.';
    if (!form.agree) nextErrors.agree = 'You must be 18 years or older and accept the policies to continue.';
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
          ? 'Account created. Please check your email to verify.'
          : 'Account created. Welcome to HobbyShare.'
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
      eyebrow="Join the community"
      title="Start sharing. Or start earning."
      subtitle="Create a free account to rent out your items, post ads, and manage all your requests in one place."
      image="https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1000&q=80"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-ink underline-offset-4 hover:underline">
            Login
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

        <Field label="Full Name" htmlFor="signup-name" error={errors.name} required>
          <Input
            id="signup-name"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            placeholder="John Doe"
            autoComplete="name"
          />
        </Field>

        <Field label="Email" htmlFor="signup-email" error={errors.email} required>
          <Input
            id="signup-email"
            type="email"
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </Field>

        <Field
          label="Password"
          htmlFor="signup-password"
          error={errors.password}
          hint="At least 8 characters."
          required
        >
          <div className="relative">
            <Input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
              placeholder="Choose a password"
              autoComplete="new-password"
              className="pe-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute end-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-bone hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Country" htmlFor="signup-country" error={errors.countryCode} required>
            <Select
              id="signup-country"
              value={form.countryCode}
              onChange={(event) => update('countryCode', event.target.value)}
            >
              <option value="">Select your country</option>
              {COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.flag} {country.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="City" htmlFor="signup-city" error={errors.city} required>
            <Input
              id="signup-city"
              value={form.city}
              onChange={(event) => update('city', event.target.value)}
              placeholder="Your city"
              autoComplete="address-level2"
            />
          </Field>
        </div>

        <Field
          label="Phone (Optional)"
          htmlFor="signup-phone"
          error={errors.phone}
          hint="Include your international country code, e.g., +44 20 123 4567."
        >
          <Input
            id="signup-phone"
            type="tel"
            value={form.phone}
            onChange={(event) => update('phone', event.target.value)}
            placeholder="+44 20 123 4567"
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
            I am 18 years or older and I accept the{' '}
            <Link to="/terms" className="font-medium text-ink underline underline-offset-2">
              Terms of Service
            </Link>
            ,{' '}
            <Link to="/privacy" className="font-medium text-ink underline underline-offset-2">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link to="/cookies" className="font-medium text-ink underline underline-offset-2">
              Cookie Policy
            </Link>
            .
          </span>
        </label>
        {errors.agree && <p className="text-xs font-medium text-danger">{errors.agree}</p>}

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Create Free Account
        </Button>

        <p className="flex items-start gap-1.5 text-[11px] leading-4 text-muted">
          <Info size={13} className="mt-0.5 shrink-0" />
          HobbyShare is for adults. Never share your passwords, card details, or identity documents in ads or messages.
        </p>
      </form>
    </AuthLayout>
  );
}

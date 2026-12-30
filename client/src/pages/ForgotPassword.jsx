import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MailCheck } from 'lucide-react';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';
import { api } from '../lib/api.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
      setSent(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Account Recovery"
      title="Forgot Password?"
      subtitle="Enter your account email and we'll send you a link to change it. The link expires in one hour."
      image="https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1000&q=80"
      footer={
        <>
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-ink underline-offset-4 hover:underline">
            Back to Login
          </Link>
        </>
      }
    >
      {sent ? (
        <div className="rounded-3xl border border-line bg-bone/40 p-6 text-center">
          <MailCheck size={32} className="mx-auto text-lime" />
          <h2 className="mt-3 font-display text-xl font-semibold">Check Your Email</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            If an account exists with <strong className="text-ink">{email.trim()}</strong>, the password reset link
            has been sent. It will expire in one hour.
          </p>
          <p className="mt-3 text-[11px] leading-5 text-muted">
            Didn't receive it? Check your spam or promotions folder, and make sure you used the same address you registered with.
          </p>
          <Link to="/login" className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline">
            <ArrowRight size={14} /> Back to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {error && (
            <p role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              {error}
            </p>
          )}
          <Field label="Email" htmlFor="forgot-email" required>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError('');
              }}
              placeholder="you@example.com"
            />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={submitting}>
            Send Reset Link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Camera, LogOut, Mail, Save, ShieldAlert, ShieldCheck } from 'lucide-react';
import Avatar from '../ui/Avatar.jsx';
import Button from '../ui/Button.jsx';
import { Field, Input, Select, Textarea } from '../ui/Field.jsx';
import PushNotificationsCard from './PushNotificationsCard.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { api } from '../../lib/api.js';
import { formatDate, toDateOnly } from '../../lib/dates.js';
import { COUNTRIES } from '../../lib/constants.js';

export default function ProfileSettings() {
  const { user, updateUser, logout, refresh } = useAuth();
  const { toast } = useToast();
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    bio: '',
    city: '',
    countryCode: '',
    phone: '',
    emailNotifications: true,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      bio: user.bio || '',
      city: user.location?.city || '',
      countryCode: user.location?.countryCode || '',
      phone: user.phone || '',
      emailNotifications: user.emailNotifications !== false,
    });
  }, [user?.id]);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleAvatar(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Please select a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Profile picture must be 5MB or less.');
      return;
    }
    setAvatarBusy(true);
    try {
      const upload = await api.upload([file]);
      const data = await api.patch('/users/me', { avatar: upload.urls[0] });
      updateUser(data.user);
      toast.success('Profile picture updated.');
    } catch (uploadError) {
      toast.error(uploadError.message);
    } finally {
      setAvatarBusy(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (form.name.trim().length < 2) nextErrors.name = 'Please enter your name.';
    if (form.city.trim().length < 2) nextErrors.city = 'Please enter your city.';
    if (!form.countryCode) nextErrors.countryCode = 'Please select a supported European country.';
    if (form.bio.length > 500) nextErrors.bio = 'Bio must be 500 characters or less.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const data = await api.patch('/users/me', {
        name: form.name.trim(),
        bio: form.bio.trim(),
        phone: form.phone.trim(),
        preferredCurrency: 'EUR',
        emailNotifications: form.emailNotifications,
        location: {
          city: form.city.trim(),
          countryCode: form.countryCode,
        },
      });
      updateUser(data.user);
      toast.success('Profile saved.');
    } catch (saveError) {
      const mapped = {};
      (saveError.errors || []).forEach((item) => {
        mapped[item.path.split('.').pop()] = item.message;
      });
      setErrors(mapped);
      toast.error(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    try {
      await logout();
      toast.success('Logged out.');
    } catch {
      toast.error('Logout failed.');
    }
  }

  async function handleResendVerification() {
    setVerifyBusy(true);
    setVerifyMessage('');
    try {
      await api.post('/auth/resend-verification');
      setVerifyMessage('Verification email resent. Please check your inbox and spam folder.');
      await refresh().catch(() => {});
    } catch (error) {
      setVerifyMessage(error.message);
      toast.error(error.message);
    } finally {
      setVerifyBusy(false);
    }
  }

  if (!user) return null;

  return (
    <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
      <div className="space-y-4">
        <div className="card p-6 text-center">
          <div className="relative mx-auto w-fit">
            <Avatar name={form.name} src={user.avatar} size="xl" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={avatarBusy}
              className="absolute -bottom-1 -end-1 grid h-9 w-9 place-items-center rounded-full border-2 border-surface bg-ink text-bone shadow-soft transition hover:bg-ink/90 disabled:opacity-50"
              aria-label="Upload a profile picture"
            >
              <Camera size={15} />
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={handleAvatar}
          />
          <h2 className="mt-4 font-display text-xl font-semibold">{form.name || user.name}</h2>
          <p className="mt-1 text-sm text-muted">
            {user.location?.city ? `${user.location.city}, ${user.location.country}` : 'Add your location'}
          </p>
          {avatarBusy && <p className="mt-2 text-[11px] text-muted">Uploading image…</p>}

          <div className="mt-5 space-y-2 border-t border-line/70 pt-4 text-start text-xs text-muted">
            <p className="flex items-center gap-2">
              <Mail size={13} /> <span className="truncate">{user.email}</span>
            </p>
            <p className={`flex items-center gap-2 ${user.emailVerified ? 'text-ink' : 'text-[#8A5C00]'}`}>
              {user.emailVerified ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
              {user.emailVerified ? 'Email verified' : 'Email not verified'}
            </p>
            {!user.emailVerified && (
              <div className="space-y-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  loading={verifyBusy}
                  onClick={handleResendVerification}
                >
                  Resend verification email
                </Button>
                {verifyMessage && (
                  <p className="text-[11px] leading-4 text-muted">{verifyMessage}</p>
                )}
              </div>
            )}
            <p className="flex items-center gap-2">
              <CalendarDays size={13} /> Member since{' '}
              {user.createdAt ? formatDate(toDateOnly(user.createdAt), { short: true }) : '—'}
            </p>
          </div>

          <Button variant="outline" size="sm" className="mt-5 w-full" icon={LogOut} onClick={handleLogout}>
            Logout
          </Button>
        </div>

        <div className="rounded-2xl border border-line bg-lime-soft/50 p-4 text-[11px] leading-5 text-ink/70">
          Your profile is public. Renters can see your name, photo, city, bio, and ratings. Email
          and phone number remain private.
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold">Profile Details</h2>
        <p className="mt-1 text-sm text-muted">Keep it updated — helps renters trust you.</p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Field label="Full Name" htmlFor="settings-name" error={errors.name} required>
            <Input
              id="settings-name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              maxLength={60}
            />
          </Field>

          <Field
            label="Email"
            htmlFor="settings-email"
            hint="Contact us if you want to change your account email."
          >
            <Input id="settings-email" value={user.email} disabled />
          </Field>

          <Field label="City" htmlFor="settings-city" error={errors.city} required>
            <Input
              id="settings-city"
              value={form.city}
              onChange={(event) => update('city', event.target.value)}
              maxLength={60}
              placeholder="e.g. Berlin"
            />
          </Field>

          <Field label="Country" htmlFor="settings-country" error={errors.countryCode} required>
            <Select
              id="settings-country"
              value={form.countryCode}
              onChange={(event) => update('countryCode', event.target.value)}
            >
              <option value="">Select a country</option>
              {COUNTRIES.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.flag} {country.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Phone (Optional)"
            htmlFor="settings-phone"
            error={errors.phone}
            hint="Include your international country code, e.g., +44 20 123 4567."
          >
            <Input
              id="settings-phone"
              type="tel"
              value={form.phone}
              onChange={(event) => update('phone', event.target.value)}
              placeholder="+44 20 123 4567"
            />
          </Field>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-bone/40 px-4 py-3.5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lime-soft text-ink">
                  <Mail size={15} />
                </span>
                <div>
                  <p className="text-sm font-semibold">Email Notifications</p>
                  <p className="mt-0.5 text-[11px] leading-5 text-muted">
                    For requests, messages, reviews, and updates. No marketing emails.
                  </p>
                </div>
              </div>
              <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={form.emailNotifications}
                  onChange={(event) => update('emailNotifications', event.target.checked)}
                  className="peer sr-only"
                  aria-label="Enable email notifications"
                />
                <span className="h-6 w-11 rounded-full bg-line transition peer-checked:bg-ink" />
                <span className="pointer-events-none absolute start-0.5 top-0.5 h-5 w-5 rounded-full bg-surface shadow-sm transition peer-checked:-translate-x-5" />
              </label>
            </div>
          </div>

          <div className="sm:col-span-2">
            <PushNotificationsCard />
          </div>

          <Field
            label="Short Bio"
            htmlFor="settings-bio"
            error={errors.bio}
            hint={`${form.bio.length}/500 characters.`}
            className="sm:col-span-2"
          >
            <Textarea
              id="settings-bio"
              value={form.bio}
              onChange={(event) => update('bio', event.target.value)}
              placeholder="What do you offer? What do you like to rent?"
              rows={4}
              maxLength={500}
            />
          </Field>
        </div>

        <div className="mt-6 flex justify-end border-t border-line/70 pt-5">
          <Button type="submit" icon={Save} loading={saving}>
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}

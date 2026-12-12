import { useEffect, useState } from 'react';
import { BellRing, Send, Smartphone } from 'lucide-react';
import Button from '../ui/Button.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  disablePush,
  enablePush,
  getPushStatus,
  pushSupported,
  sendTestPush,
} from '../../lib/push.js';

const COPY = {
  off: 'Off on this device',
  available: 'Ready to enable',
  subscribed: 'On for this device',
  blocked: 'Blocked in browser settings',
  unsupported: 'Not supported in this browser',
};

export default function PushNotificationsCard() {
  const { toast } = useToast();
  const [status, setStatus] = useState('off');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const isIos =
    typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent || '');
  const standalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches ||
      window.navigator.standalone === true);

  useEffect(() => {
    let active = true;
    getPushStatus().then((next) => {
      if (active) setStatus(next);
    });
    return () => {
      active = false;
    };
  }, []);

  async function enable() {
    setBusy('enable');
    setError('');
    try {
      setStatus(await enablePush());
      toast.success('Browser notifications enabled.');
    } catch (enableError) {
      setError(enableError.message);
      setStatus(await getPushStatus());
    } finally {
      setBusy('');
    }
  }

  async function disable() {
    setBusy('disable');
    setError('');
    try {
      setStatus(await disablePush());
      toast.success('Browser notifications turned off for this device.');
    } catch (disableError) {
      setError(disableError.message);
    } finally {
      setBusy('');
    }
  }

  async function test() {
    setBusy('test');
    setError('');
    try {
      const sent = await sendTestPush();
      toast.success(`Test notification sent to ${sent} device${sent === 1 ? '' : 's'}.`);
    } catch (testError) {
      setError(testError.message);
    } finally {
      setBusy('');
    }
  }

  const supported = pushSupported();

  return (
    <div className="rounded-2xl border border-line bg-bone/40 px-4 py-3.5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lime-soft text-ink">
            <BellRing size={15} />
          </span>
          <div>
            <p className="text-sm font-semibold">Browser notifications</p>
            <p className="mt-0.5 text-[11px] leading-5 text-muted">
              New requests, messages, reviews and pick-up reminders, even when HobbyShare is not
              open. Free and optional.
            </p>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.1em] text-muted">
              {COPY[status] || COPY.off}
            </p>
          </div>
        </div>
        <span
          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
            status === 'subscribed' ? 'bg-lime-dark' : status === 'blocked' ? 'bg-danger' : 'bg-line'
          }`}
          aria-hidden="true"
        />
      </div>

      {status === 'blocked' && (
        <p className="mt-3 rounded-xl bg-danger-soft/60 px-3 py-2 text-[11px] leading-5 text-danger">
          Notifications are blocked for this site. Open your browser’s site settings, allow
          notifications for HobbyShare, then reload this page.
        </p>
      )}

      {status === 'unsupported' && (
        <p className="mt-3 rounded-xl bg-surface px-3 py-2 text-[11px] leading-5 text-muted">
          This browser does not support web push. You will still receive in-app notifications and
          email.
        </p>
      )}

      {isIos && !standalone && supported && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-surface px-3 py-2 text-[11px] leading-5 text-muted">
          <Smartphone size={14} className="mt-0.5 shrink-0" />
          On iPhone or iPad, first add HobbyShare to your Home Screen, then enable notifications
          from the installed app.
        </p>
      )}

      {error && (
        <p className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-[11px] leading-5 text-danger">
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {status === 'subscribed' ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={Send}
              loading={busy === 'test'}
              onClick={test}
            >
              Send test
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              loading={busy === 'disable'}
              onClick={disable}
            >
              Turn off
            </Button>
          </>
        ) : (
          <Button
            type="button"
            size="sm"
            icon={BellRing}
            loading={busy === 'enable'}
            disabled={!supported || status === 'blocked'}
            onClick={enable}
          >
            Enable notifications
          </Button>
        )}
      </div>
    </div>
  );
}

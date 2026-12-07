import { Link } from 'react-router-dom';
import { ArrowLeft, Camera, Check, Euro, ShieldCheck } from 'lucide-react';
import ListingForm from '../components/listing/ListingForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const TIPS = [
  'Photograph the gear in daylight and include everything in the box.',
  'Describe any wear honestly — trust is what makes people book.',
  'Pick a daily price that feels fair for a weekend rental.',
  'Give a realistic availability window and keep it up to date.',
];

export default function CreateListing() {
  const { user } = useAuth();

  return (
    <div className="container-page py-8 lg:py-12">
      <Link
        to="/dashboard?tab=listings"
        className="inline-flex items-center gap-2 text-xs font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft size={14} /> Back to dashboard
      </Link>

      <div className="mt-5 max-w-2xl">
        <span className="eyebrow">Share your gear</span>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
          List something worth lending.
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Add photos, describe the condition and set your price. You approve every request, so you
          always stay in control of when your gear goes out.
        </p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
        <div className="min-w-0">
          <ListingForm />
        </div>

        <aside className="order-first lg:order-last">
          <div className="rounded-3xl border border-line bg-surface p-5 shadow-soft lg:sticky lg:top-24">
            <div className="flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-soft">
                <ShieldCheck size={16} />
              </span>
              <h2 className="font-display text-lg font-semibold">Listing tips</h2>
            </div>

            <ul className="mt-4 space-y-3">
              {TIPS.map((tip) => (
                <li key={tip} className="flex items-start gap-2.5 text-xs leading-5 text-ink/75">
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-lime-soft">
                    <Check size={9} strokeWidth={3} />
                  </span>
                  {tip}
                </li>
              ))}
            </ul>

            <div className="mt-5 space-y-3 border-t border-line/70 pt-4 text-[11px] leading-5 text-muted">
              <p className="flex items-start gap-2">
                <Camera size={14} className="mt-0.5 shrink-0" />
                Up to 6 photos, 5 MB each. The first photo becomes the cover.
              </p>
              <p className="flex items-start gap-2">
                <Euro size={14} className="mt-0.5 shrink-0" />
                Prices stay in your chosen currency. Renters may see an indicative conversion.
              </p>
            </div>

            <div className="mt-5 rounded-2xl bg-bone/70 p-3.5 text-[11px] leading-5 text-muted">
              Listing as <span className="font-semibold text-ink">{user?.name}</span>
              {user?.location?.city ? ` · ${user.location.city}` : ''}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

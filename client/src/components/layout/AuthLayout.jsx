import { Link } from 'react-router-dom';
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react';
import { buttonClass } from '../ui/Button.jsx';
import ImageWithFallback from '../ui/ImageWithFallback.jsx';

const POINTS = [
  'Browse gear from people nearby',
  'Request dates and message in one place',
  'Reviews only after a completed rental',
];

export default function AuthLayout({ eyebrow, title, subtitle, children, footer, image }) {
  return (
    <div className="container-page py-8 lg:py-14">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-4xl border border-line bg-surface shadow-soft">
        <div className="grid lg:grid-cols-[1fr_0.95fr]">
          <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
            <Link to="/" className="mb-8 inline-flex items-center gap-2 text-xs font-medium text-muted transition hover:text-ink">
              <ArrowLeft size={14} /> Back to HobbyShare
            </Link>

            <span className="eyebrow">{eyebrow}</span>
            <h1 className="mt-2 text-balance font-display text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              {title}
            </h1>
            {subtitle && <p className="mt-3 text-sm leading-6 text-muted">{subtitle}</p>}

            <div className="mt-7">{children}</div>

            {footer && <div className="mt-6 text-sm text-muted">{footer}</div>}

            <div className="mt-8 flex items-center gap-2 border-t border-line/70 pt-4 text-[11px] text-muted">
              <ShieldCheck size={13} />
              Secure sessions · Your data stays private
            </div>
          </div>

          <div className="relative hidden min-h-[560px] lg:block">
            <ImageWithFallback src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-ink/5" />
            <div className="absolute inset-x-0 bottom-0 p-9 text-bone">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-medium backdrop-blur">
                Peer-to-peer rental
              </span>
              <ul className="mt-5 space-y-3">
                {POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm leading-6 text-bone/90">
                    <Check size={15} className="mt-1 shrink-0 text-lime" />
                    {point}
                  </li>
                ))}
              </ul>
              <Link to="/explore" className={buttonClass('primary', 'sm', 'mt-6')}>
                Browse the marketplace
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

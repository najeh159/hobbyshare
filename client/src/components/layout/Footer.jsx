import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Globe2, Mail } from 'lucide-react';
import Logo from '../ui/Logo.jsx';
import CurrencySelect from '../ui/CurrencySelect.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useCategories } from '../../context/CategoryContext.jsx';

export default function Footer() {
  const { toast } = useToast();
  const { categories } = useCategories();
  const [email, setEmail] = useState('');

  function handleSubscribe(event) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error('Enter a valid email address.');
      return;
    }
    toast.success('You are on the list — this newsletter is a demo.');
    setEmail('');
  }

  return (
    <footer className="border-t border-line bg-bone">
      <div className="container-page py-14 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.35fr_0.8fr_0.8fr_0.7fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-6 text-muted">
              Rent the gear behind your next hobby from people nearby — and let your own equipment
              earn its keep. Built for Europe, one weekend at a time.
            </p>

            <form onSubmit={handleSubscribe} className="mt-6 max-w-sm">
              <label htmlFor="newsletter" className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                Product updates
              </label>
              <div className="mt-2 flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-4">
                <Mail size={16} className="shrink-0 text-muted" />
                <input
                  id="newsletter"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/60"
                />
                <button
                  type="submit"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-bone transition hover:bg-ink/90"
                  aria-label="Subscribe (demo)"
                >
                  <ArrowUpRight size={16} />
                </button>
              </div>
              <p className="mt-2 text-[11px] text-muted">Demo form — no emails are stored or sent.</p>
            </form>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/explore" className="text-ink/80 transition hover:text-ink">
                  All equipment
                </Link>
              </li>
              {categories.slice(0, 5).map((category) => (
                <li key={category.value}>
                  <Link
                    to={`/explore?category=${encodeURIComponent(category.value)}`}
                    className="text-ink/80 transition hover:text-ink"
                  >
                    {category.value}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">HobbyShare</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/#how-it-works" className="text-ink/80 transition hover:text-ink">
                  How it works
                </Link>
              </li>
              <li>
                <Link to="/create-listing" className="text-ink/80 transition hover:text-ink">
                  List your gear
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-ink/80 transition hover:text-ink">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/signup" className="text-ink/80 transition hover:text-ink">
                  Create an account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Legal</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/terms" className="text-ink/80 transition hover:text-ink">
                  Terms of service
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-ink/80 transition hover:text-ink">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link to="/cookies" className="text-ink/80 transition hover:text-ink">
                  Cookie policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-5 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>© {new Date().getFullYear()} HobbyShare</span>
            <span className="hidden h-1 w-1 rounded-full bg-line sm:block" />
            <span className="inline-flex items-center gap-1.5">
              <Globe2 size={13} /> Built for Europe · 27 countries supported
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded-full bg-lime-soft px-2.5 py-1 font-medium text-ink">Demo build</span>
            <CurrencySelect />
          </div>
        </div>

        <p className="mt-4 max-w-3xl text-[11px] leading-5 text-muted/80">
          This is a demonstration marketplace. Listings, reviews and users are seeded sample content;
          checkout is simulated and no payments are processed. Currency conversions use indicative
          static rates.
        </p>
      </div>
    </footer>
  );
}

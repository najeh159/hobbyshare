import { Link, useNavigate } from 'react-router-dom';
import { Globe2, Mail } from 'lucide-react';
import Logo from '../ui/Logo.jsx';
import CurrencySelect from '../ui/CurrencySelect.jsx';
import { useCategories } from '../../context/CategoryContext.jsx';
import { adsConfigured, loadAdPrivacySettings } from '../../lib/ads.js';
import { CONTACT_EMAIL } from '../../lib/constants.js';

export default function Footer() {
  const { categories } = useCategories();
  const navigate = useNavigate();

  const handlePrivacySettings = async () => {
    if (!(await loadAdPrivacySettings())) navigate('/cookies');
  };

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

            <div className="mt-6 max-w-sm rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                Need a hand?
              </p>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-ink hover:underline"
              >
                <Mail size={15} /> {CONTACT_EMAIL}
              </a>
              <p className="mt-2 text-[11px] leading-5 text-muted">
                Account help, moderation appeals and privacy requests.
              </p>
            </div>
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
                <Link to="/guides" className="text-ink/80 transition hover:text-ink">
                  Rental guides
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
              {adsConfigured && (
                <li>
                  <button
                    type="button"
                    onClick={handlePrivacySettings}
                    className="text-ink/80 transition hover:text-ink"
                  >
                    Privacy settings
                  </button>
                </li>
              )}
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
            <span className="rounded-full bg-lime-soft px-2.5 py-1 font-medium text-ink">
              Peer-to-peer
            </span>
            <CurrencySelect />
          </div>
        </div>

        <p className="mt-4 max-w-3xl text-[11px] leading-5 text-muted/80">
          Rentals are agreed directly between members. HobbyShare does not process payments, hold
          deposits or provide insurance. Currency conversions use indicative rates; the agreed listing
          currency is binding.
        </p>
      </div>
    </footer>
  );
}

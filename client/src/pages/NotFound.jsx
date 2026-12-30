import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { buttonClass } from '../components/ui/Button.jsx';
import { useSeo } from '../lib/seo.js';

export default function NotFound() {
  useSeo({
    title: 'Page Not Found · HobbyShare',
    description: 'The page you are looking for does not exist. Return to the homepage or explore rental listings.',
    noindex: true,
  });
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <span className="rounded-full bg-lime-soft px-3 py-1 text-[11px] font-semibold text-ink/70">
        404 · Page Not Found
      </span>
      <h1 className="mt-5 max-w-xl text-balance font-display text-4xl font-semibold sm:text-6xl">
        This hobby hasn't been invented yet.
      </h1>
      <p className="mt-4 max-w-md text-sm leading-6 text-muted">
        The page you are looking for has moved or never existed. There are plenty of listings waiting for you on the
        explore page.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/explore" className={buttonClass('primary', 'lg')}>
          <Compass size={17} /> Explore Listings
        </Link>
        <Link to="/" className={buttonClass('outline', 'lg')}>
          <Home size={17} /> Return to Homepage
        </Link>
      </div>
    </div>
  );
}

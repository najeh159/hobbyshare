import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { buttonClass } from '../components/ui/Button.jsx';

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <span className="rounded-full bg-lime-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/70">
        404 · Page not found
      </span>
      <h1 className="mt-5 max-w-xl text-balance font-display text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">
        This hobby hasn’t been invented yet.
      </h1>
      <p className="mt-4 max-w-md text-sm leading-6 text-muted">
        The page you’re looking for moved or never existed. There’s plenty of gear waiting on the
        explore page.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/explore" className={buttonClass('primary', 'lg')}>
          <Compass size={17} /> Explore gear
        </Link>
        <Link to="/" className={buttonClass('outline', 'lg')}>
          <Home size={17} /> Back home
        </Link>
      </div>
    </div>
  );
}

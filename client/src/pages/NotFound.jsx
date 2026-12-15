import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { buttonClass } from '../components/ui/Button.jsx';
import { useSeo } from '../lib/seo.js';

export default function NotFound() {
  useSeo({
    title: 'الصفحة ما موجوداش · HobbyShare',
    description: 'الصفحة اللي تلوّج عليها ما موجوداش. ارجع للرئيسية ولا قلّب على حوايج للكراء.',
    noindex: true,
  });
  return (
    <div className="container-page flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <span className="rounded-full bg-lime-soft px-3 py-1 text-[11px] font-semibold text-ink/70">
        404 · الصفحة ما موجوداش
      </span>
      <h1 className="mt-5 max-w-xl text-balance font-display text-4xl font-semibold sm:text-6xl">
        الهواية هذي مازالت ما تخترعتش.
      </h1>
      <p className="mt-4 max-w-md text-sm leading-6 text-muted">
        الصفحة اللي تلوّج عليها تحرّكت ولا عمرها ما كانت. فمّا برشة حوايج تستنّاك في صفحة
        الاستكشاف.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/explore" className={buttonClass('primary', 'lg')}>
          <Compass size={17} /> قلّب على حوايج
        </Link>
        <Link to="/" className={buttonClass('outline', 'lg')}>
          <Home size={17} /> رجّع للرئيسية
        </Link>
      </div>
    </div>
  );
}

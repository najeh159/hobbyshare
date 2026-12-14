import { Link } from 'react-router-dom';

export default function Logo({ light = false, className = '' }) {
  return (
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="الصفحة الرئيسية متاع HobbyShare">
      <span className="grid h-9 w-9 place-items-center rounded-[13px] bg-lime text-ink shadow-sm transition duration-300 group-hover:-rotate-6">
        <span className="font-display text-[21px] font-bold leading-none">h</span>
      </span>
      <span
        className={`font-display text-[21px] font-semibold tracking-[-0.03em] ${light ? 'text-bone' : 'text-ink'}`}
      >
        HobbyShare
      </span>
    </Link>
  );
}

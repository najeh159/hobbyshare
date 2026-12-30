import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import Logo from '../ui/Logo.jsx';
import Avatar from '../ui/Avatar.jsx';
import NotificationBell from '../notifications/NotificationBell.jsx';
import { buttonClass } from '../ui/Button.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const { toast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  async function handleLogout() {
    try {
      await logout();
      toast.success('You have logged out. See you soon.');
      navigate('/');
    } catch {
      toast.error('We could not log you out. Please try again.');
    }
  }

  const firstName = user?.name?.split(' ')[0];

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line/70 bg-bone/85 backdrop-blur-xl">
        <div className="container-page flex h-[72px] items-center justify-between gap-4">
          <Logo />

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
            <Link
              to="/explore"
              className={`text-sm font-medium transition hover:text-ink ${
                location.pathname === '/explore' ? 'text-ink' : 'text-muted'
              }`}
            >
              Explore
            </Link>
            <Link to="/#how-it-works" className="text-sm font-medium text-muted transition hover:text-ink">
              How it works
            </Link>
            <Link
              to="/guides"
              className={`text-sm font-medium transition hover:text-ink ${
                location.pathname.startsWith('/guides') ? 'text-ink' : 'text-muted'
              }`}
            >
              Guides
            </Link>
            <Link
              to="/safety"
              className={`text-sm font-medium transition hover:text-ink ${
                location.pathname === '/safety' ? 'text-ink' : 'text-muted'
              }`}
            >
              Safety
            </Link>
            <Link
              to="/help"
              className={`text-sm font-medium transition hover:text-ink ${
                location.pathname === '/help' ? 'text-ink' : 'text-muted'
              }`}
            >
              Help
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationBell />

            <Link
              to={user ? '/create-listing' : '/signup'}
              className={buttonClass('outline', 'sm', 'hidden md:inline-flex')}
            >
              <Plus size={15} />
              List your items
            </Link>

            {loading ? (
              <div className="h-9 w-24 animate-pulse rounded-full bg-line/70" />
            ) : user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  className="flex items-center gap-2 rounded-full border border-line bg-white/70 p-1 pe-2.5 transition hover:border-ink/20 hover:shadow-sm"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                >
                  <Avatar name={user.name} src={user.avatar} size="sm" />
                  <span className="hidden max-w-24 truncate text-sm font-medium sm:block">{firstName}</span>
                  <ChevronDown size={14} className="text-muted" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute end-0 mt-2 w-60 overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-lift animate-pop-in"
                  >
                    <div className="border-b border-line/70 px-3 py-2.5">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                    <Link
                      to="/dashboard"
                      className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-bone"
                      role="menuitem"
                    >
                      <LayoutDashboard size={16} /> Dashboard
                    </Link>
                    <Link
                      to={`/profile/${user.id}`}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-bone"
                      role="menuitem"
                    >
                      <UserRound size={16} /> Profile
                    </Link>
                    <Link
                      to="/dashboard?tab=saved"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-bone"
                      role="menuitem"
                    >
                      <Heart size={16} /> Favorites
                    </Link>
                    <Link
                      to="/notifications"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-bone"
                      role="menuitem"
                    >
                      <Bell size={16} /> Notifications
                    </Link>
                    {(user.role === 'admin' || user.role === 'owner') && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-bone"
                        role="menuitem"
                      >
                        <ShieldCheck size={16} /> Admin
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-danger transition hover:bg-danger-soft"
                      role="menuitem"
                    >
                      <LogOut size={16} /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink transition hover:bg-ink/[0.05] sm:block"
                >
                  Login
                </Link>
                <Link to="/signup" className={buttonClass('primary', 'sm')}>
                  Sign up for free
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-full border border-line bg-white/60 text-ink lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-bone lg:hidden">
          <div className="container-page flex h-[72px] items-center justify-between border-b border-line">
            <Logo />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white/60"
              aria-label="Close menu"
            >
              <X size={19} />
            </button>
          </div>
          <div className="container-page py-8">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              <Link
                to="/explore"
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                Explore items
              </Link>
              <Link
                to="/#how-it-works"
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                How it works
              </Link>
              <Link
                to="/guides"
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                Guides
              </Link>
              <Link
                to="/safety"
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                Safety and Trust
              </Link>
              <Link
                to="/help"
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                Help
              </Link>
              <Link
                to={user ? '/create-listing' : '/signup'}
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                List your items
              </Link>
            </nav>

            <div className="my-6 h-px bg-line" />

            {user ? (
              <div className="space-y-2">
                <Link
                  to="/dashboard"
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium transition hover:bg-white"
                >
                  <LayoutDashboard size={18} /> Dashboard
                </Link>
                <Link
                  to={`/profile/${user.id}`}
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium transition hover:bg-white"
                >
                  <UserRound size={18} /> Profile
                </Link>
                <Link
                  to="/dashboard?tab=saved"
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium transition hover:bg-white"
                >
                  <Heart size={18} /> Favorites
                </Link>
                <Link
                  to="/notifications"
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium transition hover:bg-white"
                >
                  <Bell size={18} /> Notifications
                </Link>
                {(user.role === 'admin' || user.role === 'owner') && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium transition hover:bg-white"
                  >
                    <ShieldCheck size={18} /> Admin
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium text-danger transition hover:bg-danger-soft"
                >
                  <LogOut size={18} /> Logout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link to="/login" className={buttonClass('outline', 'lg')}>
                  Login
                </Link>
                <Link to="/signup" className={buttonClass('primary', 'lg')}>
                  Sign up for free
                </Link>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between rounded-2xl border border-line bg-white/70 px-4 py-3">
              <span className="text-sm font-medium">Display Currency</span>
              <CurrencySelect />
            </div>

            <p className="mt-8 text-xs leading-5 text-muted">
              HobbyShare helps people across supported European countries rent hobby gear from one another. Listings are priced in euros, and members arrange payment directly.
            </p>
          </div>
        </div>
      )}
    </>
  );
}

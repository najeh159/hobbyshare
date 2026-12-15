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
      toast.success('خرجت. نراك قريب.');
      navigate('/');
    } catch {
      toast.error('ما نجّمناش نخرّجوك. عاود المحاولة.');
    }
  }

  const firstName = user?.name?.split(' ')[0];

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line/70 bg-bone/85 backdrop-blur-xl">
        <div className="container-page flex h-[72px] items-center justify-between gap-4">
          <Logo />

          <nav className="hidden items-center gap-7 lg:flex" aria-label="التنقّل الرئيسي">
            <Link
              to="/explore"
              className={`text-sm font-medium transition hover:text-ink ${
                location.pathname === '/explore' ? 'text-ink' : 'text-muted'
              }`}
            >
              استكشف
            </Link>
            <Link to="/#how-it-works" className="text-sm font-medium text-muted transition hover:text-ink">
              كيفاش يخدم
            </Link>
            <Link
              to="/guides"
              className={`text-sm font-medium transition hover:text-ink ${
                location.pathname.startsWith('/guides') ? 'text-ink' : 'text-muted'
              }`}
            >
              أدلّة
            </Link>
            <Link
              to="/safety"
              className={`text-sm font-medium transition hover:text-ink ${
                location.pathname === '/safety' ? 'text-ink' : 'text-muted'
              }`}
            >
              الأمان
            </Link>
            <Link
              to="/help"
              className={`text-sm font-medium transition hover:text-ink ${
                location.pathname === '/help' ? 'text-ink' : 'text-muted'
              }`}
            >
              مساعدة
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationBell />

            <Link
              to={user ? '/create-listing' : '/signup'}
              className={buttonClass('outline', 'sm', 'hidden md:inline-flex')}
            >
              <Plus size={15} />
              كرّي حوايجك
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
                      <LayoutDashboard size={16} /> لوحتي
                    </Link>
                    <Link
                      to={`/profile/${user.id}`}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-bone"
                      role="menuitem"
                    >
                      <UserRound size={16} /> بروفايلي
                    </Link>
                    <Link
                      to="/dashboard?tab=saved"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-bone"
                      role="menuitem"
                    >
                      <Heart size={16} /> المفضّلة
                    </Link>
                    <Link
                      to="/notifications"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-bone"
                      role="menuitem"
                    >
                      <Bell size={16} /> إشعارات
                    </Link>
                    {(user.role === 'admin' || user.role === 'owner') && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-bone"
                        role="menuitem"
                      >
                        <ShieldCheck size={16} /> الإدارة
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-danger transition hover:bg-danger-soft"
                      role="menuitem"
                    >
                      <LogOut size={16} /> اخرج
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
                  دخول
                </Link>
                <Link to="/signup" className={buttonClass('primary', 'sm')}>
                  سجّل مجانًا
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
                استكشف الحوايج
              </Link>
              <Link
                to="/#how-it-works"
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                كيفاش يخدم
              </Link>
              <Link
                to="/guides"
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                أدلّة
              </Link>
              <Link
                to="/safety"
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                الأمان والثقة
              </Link>
              <Link
                to="/help"
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                المساعدة
              </Link>
              <Link
                to={user ? '/create-listing' : '/signup'}
                className="rounded-2xl px-3 py-3.5 font-display text-2xl font-semibold transition hover:bg-white"
              >
                كرّي حوايجك
              </Link>
            </nav>

            <div className="my-6 h-px bg-line" />

            {user ? (
              <div className="space-y-2">
                <Link
                  to="/dashboard"
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium transition hover:bg-white"
                >
                  <LayoutDashboard size={18} /> لوحتي
                </Link>
                <Link
                  to={`/profile/${user.id}`}
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium transition hover:bg-white"
                >
                  <UserRound size={18} /> بروفايلي
                </Link>
                <Link
                  to="/dashboard?tab=saved"
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium transition hover:bg-white"
                >
                  <Heart size={18} /> المفضّلة
                </Link>
                <Link
                  to="/notifications"
                  className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium transition hover:bg-white"
                >
                  <Bell size={18} /> إشعارات
                </Link>
                {(user.role === 'admin' || user.role === 'owner') && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium transition hover:bg-white"
                  >
                    <ShieldCheck size={18} /> الإدارة
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-[15px] font-medium text-danger transition hover:bg-danger-soft"
                >
                  <LogOut size={18} /> اخرج
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link to="/login" className={buttonClass('outline', 'lg')}>
                  دخول
                </Link>
                <Link to="/signup" className={buttonClass('primary', 'lg')}>
                  سجّل مجانًا
                </Link>
              </div>
            )}

            <div className="mt-8 flex items-center justify-between rounded-2xl border border-line bg-white/70 px-4 py-3">
              <span className="text-sm font-medium">عملة العرض</span>
              <CurrencySelect />
            </div>

            <p className="mt-8 text-xs leading-5 text-muted">
              HobbyShare سوق تونسي بين الناس لكراء حوايج الهوايات. الأسعار بالدينار التونسي، والدفع
              والضمانة يتّفقو عليهم الأعضاء مباشرة وقت التسليم.
            </p>
          </div>
        </div>
      )}
    </>
  );
}

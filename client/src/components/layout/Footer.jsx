import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Mail } from 'lucide-react';
import Logo from '../ui/Logo.jsx';
import { useCategories } from '../../context/CategoryContext.jsx';
import { adsConfigured, loadAdPrivacySettings } from '../../lib/ads.js';
import { CONTACT_EMAIL } from '../../lib/constants.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Footer() {
  const { categories } = useCategories();
  const { user } = useAuth();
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
              كرّي الحوايج اللي وراء هوايتك الجاية من عند ناس قريبين منك — وخلّي حوايجك أنتَ تربح
              بين الاستعمالات. مبني لتونس، سيمانة بسيمانة.
            </p>

            <div className="mt-6 max-w-sm rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs font-semibold text-muted">تحتاج عون؟</p>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-ink hover:underline"
              >
                <Mail size={15} /> {CONTACT_EMAIL}
              </a>
              <p className="mt-2 text-[11px] leading-5 text-muted">
                مساعدة في الحساب، اعتراضات الإشراف وطلبات الخصوصية.
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-muted">قلّب</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/explore" className="text-ink/80 transition hover:text-ink">
                  كل الحوايج
                </Link>
              </li>
              {categories.slice(0, 5).map((category) => (
                <li key={category.value}>
                  <Link
                    to={`/explore?category=${encodeURIComponent(category.value)}`}
                    className="text-ink/80 transition hover:text-ink"
                  >
                    {category.label || category.value}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-muted">HobbyShare</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/#how-it-works" className="text-ink/80 transition hover:text-ink">
                  كيفاش يخدم
                </Link>
              </li>
              <li>
                <Link to="/guides" className="text-ink/80 transition hover:text-ink">
                  أدلّة الكراء
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-ink/80 transition hover:text-ink">
                  عن HobbyShare
                </Link>
              </li>
              <li>
                <Link to="/safety" className="text-ink/80 transition hover:text-ink">
                  الأمان والثقة
                </Link>
              </li>
              <li>
                <Link to="/help" className="text-ink/80 transition hover:text-ink">
                  المساعدة والأسئلة
                </Link>
              </li>
              {user ? (
                <>
                  <li>
                    <Link to="/create-listing" className="text-ink/80 transition hover:text-ink">
                      كرّي حوايجك
                    </Link>
                  </li>
                  <li>
                    <Link to="/dashboard" className="text-ink/80 transition hover:text-ink">
                      لوحتي
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/signup" className="text-ink/80 transition hover:text-ink">
                      اعمل حساب مجانًا
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="text-ink/80 transition hover:text-ink">
                      سجّل دخول
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-muted">قانوني</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/terms" className="text-ink/80 transition hover:text-ink">
                  شروط الاستعمال
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-ink/80 transition hover:text-ink">
                  سياسة الخصوصية
                </Link>
              </li>
              <li>
                <Link to="/cookies" className="text-ink/80 transition hover:text-ink">
                  سياسة الكوكيز
                </Link>
              </li>
              {adsConfigured && (
                <li>
                  <button
                    type="button"
                    onClick={handlePrivacySettings}
                    className="text-ink/80 transition hover:text-ink"
                  >
                    إعدادات الخصوصية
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
              <MapPin size={13} /> جربة، مدنين · تونس
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded-full bg-lime-soft px-2.5 py-1 font-medium text-ink">
              كراء بين الناس
            </span>
          </div>
        </div>

        <p className="mt-4 max-w-3xl text-[11px] leading-5 text-muted/80">
          الكراء يتّفق عليه مباشرة بين الأعضاء. HobbyShare ما يعالجش الدفع، وما يحبسش ضمانات وما
          يوفّرش تأمين. الدفع والضمانة كاش وقت التسليم، والسعر المتفق عليه بالدينار التونسي.
        </p>
      </div>
    </footer>
  );
}

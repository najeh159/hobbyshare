import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpLeft,
  BookOpen,
  CalendarDays,
  Check,
  Search,
  ShieldCheck,
  Sparkles,
  Clock,
} from 'lucide-react';
import SearchBar from '../components/listing/SearchBar.jsx';
import ListingCard from '../components/listing/ListingCard.jsx';
import ListingGrid from '../components/listing/ListingGrid.jsx';
import CategoryIcon from '../components/ui/CategoryIcon.jsx';
import ImageWithFallback from '../components/ui/ImageWithFallback.jsx';
import { buttonClass } from '../components/ui/Button.jsx';
import AdSlot from '../components/ads/AdSlot.jsx';
import { BENEFITS, POPULAR_SEARCHES } from '../lib/constants.js';
import { api } from '../lib/api.js';
import { useSeo, websiteJsonLd } from '../lib/seo.js';
import { useCategories } from '../context/CategoryContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { GUIDES } from '../content/guides.js';

const HERO_PHOTOS = {
  main: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1000&q=80',
  small: 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=700&q=80',
};

const HOW_IT_WORKS = [
  {
    icon: Search,
    title: 'لقى اللي تحب',
    text: 'قلّب حسب النوع والمدينة وسعر النهار. كل إعلان يوضّح شنوّة داخل مع الحاجة.',
  },
  {
    icon: CalendarDays,
    title: 'اختار التواريخ',
    text: 'حدّد الأيام وابعث الطلب. صاحب الحاجة يقبل، والتواريخ تتقفل على اسمك.',
  },
  {
    icon: Sparkles,
    title: 'اخرج وعيش',
    text: 'تقابلو في بلاصة قريبة، استمتع بالحاجة وردّها وقت ما تكمّل. بلا اشتراكات وبلا تخزين.',
  },
];

export default function Landing() {
  const { categories } = useCategories();
  const { user } = useAuth();
  useSeo({
    title: 'HobbyShare تونس — كرّي هوايتك من عند ناس قريبين',
    description:
      'كرّي كاميرا، بسكليت، ڨيتار، خيمة وأكثر من عند ناس في جربة ومدنين. الدفع كاش وقت التسليم، والسعر بالدينار التونسي.',
    image: HERO_PHOTOS.main,
    jsonLd: websiteJsonLd(),
  });
  const [featured, setFeatured] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([api.get('/listings?featured=true&limit=4'), api.get('/listings?sort=newest&limit=4')])
      .then(([featuredData, recentData]) => {
        if (!active) return;
        setFeatured(featuredData.listings);
        setRecent(recentData.listings);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 top-24 h-72 w-72 rounded-full bg-lime/25 blur-3xl" />
        <div className="container-page relative grid items-center gap-14 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-dark" />
              كراء بين الناس · جربة ومدنين · تونس
            </span>

            <h1 className="mt-6 max-w-[620px] text-balance font-display text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-[1.08]">
              هوايتك الجاية{' '}
              <span className="relative inline-block whitespace-nowrap">
                <span className="absolute inset-x-0 bottom-[0.08em] -z-10 h-[0.26em] -rotate-1 rounded-full bg-lime" />
                تبدأ هنا.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-balance text-[16px] leading-7 text-muted sm:text-[17px]">
              كرّي كاميرا، ڨيتار، خيمة وأكثر من عند ناس قريبين منك — لنهاية السيمانة، لمشروع ولا
              للموسم كامل. جرّب أكثر، املُك أقل.
            </p>

            <div className="mt-8 max-w-xl">
              <SearchBar />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted">الأكثر تقليبًا:</span>
              {POPULAR_SEARCHES.map((term) => (
                <Link
                  key={term}
                  to={`/explore?q=${encodeURIComponent(term)}`}
                  className="rounded-full border border-line bg-white/60 px-3 py-1 text-xs font-medium text-ink/75 transition hover:border-ink/25 hover:text-ink"
                >
                  {term}
                </Link>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted">
              {['بلا معلومية اشتراك', 'تسليم من يد ليد', 'تواريخ مرنة'].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-lime-soft">
                    <Check size={10} strokeWidth={3} />
                  </span>
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[460px] pb-10 ps-4 lg:pb-6">
            <div className="pointer-events-none absolute -left-10 top-12 h-48 w-48 rounded-full bg-lime/50 blur-2xl" />
            <div className="relative -rotate-[1.5deg] overflow-hidden rounded-[2.5rem] border-4 border-white shadow-lift">
              <ImageWithFallback
                src={HERO_PHOTOS.main}
                alt="كاميرا متاحة للكراء على HobbyShare"
                className="aspect-[4/5] w-full object-cover"
                loading="eager"
                fetchPriority="high"
              />
              <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink/45 to-transparent" />
              <div className="absolute bottom-4 inset-x-4 flex items-center justify-between text-bone">
                <div>
                  <p className="text-[10px] text-bone/70">حوايج للكراء</p>
                  <p className="font-display text-base font-semibold">كاميرا تصوير</p>
                </div>
                <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium backdrop-blur">
                  جربة
                </span>
              </div>
            </div>

            <div className="absolute -bottom-2 -right-4 w-36 rotate-[4deg] overflow-hidden rounded-3xl border-4 border-white shadow-lift sm:w-44">
              <ImageWithFallback
                src={HERO_PHOTOS.small}
                alt="ڨيتار متاح للكراء على HobbyShare"
                className="aspect-square w-full object-cover"
              />
            </div>

            <div className="absolute -left-2 top-16 rounded-2xl border border-line/70 bg-white/95 px-3.5 py-2.5 shadow-lift backdrop-blur animate-fade-up">
              <p className="text-[10px] text-muted">تسعير واضح</p>
              <p className="mt-0.5 font-display text-base font-semibold">بالدينار التونسي</p>
              <p className="mt-0.5 text-[10px] text-muted">تسليم وجهًا لوجه</p>
            </div>

            <div className="absolute bottom-10 left-0 flex items-center gap-2.5 rounded-2xl border border-line/70 bg-white/95 px-3.5 py-2.5 shadow-lift backdrop-blur">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-soft text-ink">
                <ShieldCheck size={16} />
              </span>
              <div>
                <p className="text-[10px] text-muted">موافقة صاحب الحاجة</p>
                <p className="mt-0.5 text-[11px] font-medium text-ink">التواريخ تتقفل وقت القبول</p>
              </div>
            </div>
          </div>
        </div>

        <div className="container-page relative pb-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-white/60 px-5 py-4 text-xs text-muted sm:px-7">
            <span className="inline-flex items-center gap-2 font-medium text-ink">
              <ShieldCheck size={16} /> سوق كراء مبني على الثقة
            </span>
            <span className="hidden h-4 w-px bg-line sm:block" />
            <span>الطلب يتقبل من صاحب الحاجة</span>
            <span className="hidden h-4 w-px bg-line sm:block" />
            <span>الأسعار بالدينار التونسي</span>
            <span className="hidden h-4 w-px bg-line sm:block" />
            <span>جربة، مدنين وباقي تونس</span>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">قلّب حسب هوايتك</span>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              لكل هواية حاجة.
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
          >
            شوف كل الحوايج <ArrowUpLeft size={15} />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          {categories.map((category) => (
            <Link
              key={category.value}
              to={`/explore?category=${encodeURIComponent(category.value)}`}
              className="group flex flex-col justify-between gap-8 rounded-3xl border border-line bg-surface p-4 transition duration-300 hover:-translate-y-1 hover:border-ink/15 hover:shadow-soft"
            >
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft text-ink transition group-hover:bg-lime">
                <CategoryIcon name={category.icon} size={20} />
              </span>
              <span>
                <span className="block text-sm font-semibold leading-snug">
                  {category.label || category.value}
                </span>
                <span className="mt-1 block text-[11px] text-muted">{category.blurb}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="container-page pb-16 lg:pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">مختارة هذا السيمانة</span>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              حوايج مختارة.
            </h2>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
          >
            شوف الكل <ArrowLeft size={15} />
          </Link>
        </div>

        {error ? (
          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-3xl border border-danger/20 bg-danger-soft/50 px-6 py-5 sm:flex-row sm:items-center">
            <p className="text-sm text-danger">{error}</p>
            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="btn btn-outline btn-sm">
              عاود المحاولة
            </button>
          </div>
        ) : loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-80 animate-pulse rounded-3xl bg-line/60" />
            ))}
          </div>
        ) : featured.length ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <LaunchNotice />
        )}
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-24 bg-ink py-20 text-bone lg:py-24">
        <div className="container-page">
          <div className="max-w-2xl">
            <span className="eyebrow text-bone/50">كيفاش يخدم HobbyShare</span>
            <h2 className="mt-3 text-balance font-display text-3xl font-semibold sm:text-5xl">
              ثلاث خطوات من الفضول لخطة السبت.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-6 text-bone/60">
              بلا تطبيقات تتسجّل وبلا معلوميات. غير كلام مع صاحب الحاجة وتسليم في بلاصة قريبة.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-lime/30 hover:bg-white/[0.06]"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime text-ink">
                      <Icon size={20} />
                    </span>
                    <span className="font-display text-3xl font-semibold text-white/20">0{index + 1}</span>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-bone/60">{step.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recently listed */}
      <section className="container-page py-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">جديد على الرف</span>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              زادو هنا.
            </h2>
          </div>
          <Link
            to="/explore?sort=newest"
            className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
          >
            شوف الجديد <ArrowLeft size={15} />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <ListingGrid loading skeletonCount={4} />
          ) : recent.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {recent.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : (
            <LaunchNotice />
          )}
        </div>
      </section>

      {/* Benefits */}
      <section className="container-page pb-16 lg:pb-24">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-4xl border border-line bg-surface p-7 sm:p-9">
            <span className="eyebrow">للمستأجرين</span>
            <h3 className="mt-3 font-display text-3xl font-semibold">جرّب قبل ما تشري.</h3>
            <p className="mt-3 max-w-md text-sm leading-6 text-muted">
              جرّب هواية جديدة بلا ما تخلّص برشة فلوس في حوايج غالية. كرّي بالضبط اللي تحتاجه، في
              الوقت اللي تحتاجه.
            </p>
            <ul className="mt-6 space-y-3">
              {BENEFITS.renters.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-lime-soft">
                    <Check size={11} strokeWidth={3} />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
            <Link to="/explore" className={buttonClass('dark', 'md', 'mt-7')}>
              شوف الحوايج <ArrowLeft size={16} />
            </Link>
          </div>

          <div className="relative overflow-hidden rounded-4xl bg-lime p-7 text-ink sm:p-9">
            <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-white/30 blur-2xl" />
            <span className="eyebrow text-ink/60">لأصحاب الحوايج</span>
            <h3 className="mt-3 font-display text-3xl font-semibold">
              خلّي حوايجك تخلّص على روحها.
            </h3>
            <p className="mt-3 max-w-md text-sm leading-6 text-ink/70">
              الكاميرا، الخيمة ولا الآلة اللي راقدة في الدار تنجم تعاون واحد آخر يبدا هواية — وتدخّل
              لك فلوس بين الاستعمالات.
            </p>
            <ul className="mt-6 space-y-3">
              {BENEFITS.owners.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3 text-sm">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink text-lime">
                    <Check size={11} strokeWidth={3} />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
            <Link to={user ? '/create-listing' : '/signup'} className={buttonClass('dark', 'md', 'mt-7')}>
              كرّي حوايجك <ArrowLeft size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="container-page pb-16 lg:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">كيفاش يشدّ بعضه</span>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              مبني على تسليم حقيقي.
            </h2>
          </div>
          <p className="max-w-sm text-xs leading-5 text-muted">
            قواعد السوق اللي تحمي الطرفين في كل كراء.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Search,
              title: 'محلي بالطبيعة',
              body: 'قلّب حسب المدينة، شوف الحاجة وقت التسليم واتّفق على التفاصيل مباشرة مع صاحبها.',
            },
            {
              icon: CalendarDays,
              title: 'تواريخ تتحفظ',
              body: 'كل نهار كراء محسوب، الحجوزات المقبولة تقفل الروزنامة، والطلبات المتعارضة تترفض وحدها.',
            },
            {
              icon: ShieldCheck,
              title: 'محاسبة بالعادة',
              body: 'التقييم يتفتح غير بعد كراء مكمّل، والمحتوى المبلّغ عليه يشوفه إنسان مع سبب وإمكانية اعتراض.',
            },
          ].map((card) => (
            <div key={card.title} className="flex flex-col rounded-3xl border border-line bg-surface p-6">
              <card.icon size={22} className="text-lime-dark" />
              <h3 className="mt-4 font-display text-lg font-semibold">{card.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-ink/75">{card.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Guides */}
      <section className="container-page pb-16 lg:pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <span className="eyebrow">أدلّة الكراء</span>
            <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
              اقرى قبل ما تكرّي.
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              نصائح عملية للتسليم، الدفع كاش، العناية بالحوايج والاختيار بين الشراء والكراء.
            </p>
          </div>
          <Link
            to="/guides"
            className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
          >
            كل الأدلّة <ArrowLeft size={15} />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {GUIDES.slice(0, 3).map((guide) => (
            <Link
              key={guide.slug}
              to={`/guides/${guide.slug}`}
              className="group flex flex-col rounded-3xl border border-line bg-surface p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
            >
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-lime-soft px-2.5 py-1 text-[10px] font-semibold text-ink">
                <BookOpen size={11} /> {guide.category}
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold leading-snug group-hover:underline">
                {guide.title}
              </h3>
              <p className="mt-2 flex-1 text-[13px] leading-6 text-muted">{guide.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <Clock size={12} /> {guide.readMinutes} دقايق قراية
                </span>
                <ArrowLeft size={14} className="transition group-hover:-translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* One below-the-fold ad unit, only requested for visitors in Tunisia. */}
      <section className="container-page pb-6">
        <AdSlot className="mx-auto max-w-4xl" />
      </section>

      {/* CTA */}
      <section className="container-page pb-20">
        <div className="relative overflow-hidden rounded-4xl bg-ink px-7 py-12 text-bone sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-lime/20 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <span className="eyebrow text-bone/50">واجد وقت ما تحب</span>
              <h2 className="mt-3 text-balance font-display text-4xl font-semibold sm:text-5xl">
                الخزانة عامرة. هوايتك الجاية ناقصة.
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-6 text-bone/60">
                شوف اللي موجود قريب منك اليوم، ولا حوّل الحوايج اللي عندك لإعلان كراء جديد.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/explore" className={buttonClass('primary', 'lg')}>
                شوف الحوايج <ArrowLeft size={17} />
              </Link>
              <Link
                to={user ? '/create-listing' : '/signup'}
                className="btn btn-lg border border-white/20 text-bone transition hover:bg-white/10"
              >
                كرّي حوايجك
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function LaunchNotice() {
  return (
    <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-3xl border border-line bg-surface px-6 py-7 sm:flex-row sm:items-center">
      <div className="max-w-xl">
        <p className="font-display text-lg font-semibold">
          ما فمّاش إعلانات منشورة توّا.
        </p>
        <p className="mt-1 text-sm leading-6 text-muted">
          نبداو بحوايج حقيقية من جربة ومدنين. إذا عندك كاميرا، ڨيتار، خيمة ولا تجهيزات
          راقدة، اعمل حساب وانشر أول إعلان مجانًا.
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <Link to="/signup" className={buttonClass('dark', 'sm')}>
          انشر إعلان
        </Link>
        <Link to="/guides" className={buttonClass('outline', 'sm')}>
          أدلّة الكراء
        </Link>
      </div>
    </div>
  );
}

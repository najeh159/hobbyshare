import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, LockKeyhole, Wrench } from 'lucide-react';
import ListingForm from '../components/listing/ListingForm.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import PageLoader from '../components/ui/Spinner.jsx';
import { buttonClass } from '../components/ui/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';

export default function EditListing() {
  const { id } = useParams();
  const { user } = useAuth();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/listings/${id}`)
      .then((data) => {
        if (active) setListing(data.listing);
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
  }, [id]);

  if (loading) return <PageLoader label="نحمّلو في إعلانك…" />;

  if (error || !listing) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={Wrench}
          title="الإعلان ما لقيناهش"
          description={error || 'يمكن الإعلان هذا تحيّد.'}
          action={
            <Link to="/dashboard?tab=listings" className={buttonClass('dark', 'md')}>
              رجّع لإعلاناتي
            </Link>
          }
        />
      </div>
    );
  }

  if (user?.id !== listing.ownerId) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={LockKeyhole}
          title="الإعلان هذا متاع حد آخر"
          description="تنجم تعدّل غير الإعلانات اللي عملتها انتَ."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to={`/item/${listing.id}`} className={buttonClass('dark', 'md')}>
                شوف الإعلان
              </Link>
              <Link to="/dashboard?tab=listings" className={buttonClass('outline', 'md')}>
                إعلاناتي
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-page py-8 lg:py-12">
      <Link
        to={`/item/${listing.id}`}
        className="inline-flex items-center gap-2 text-xs font-medium text-muted transition hover:text-ink"
      >
        <ArrowRight size={14} /> رجّع للإعلان
      </Link>

      <div className="mt-5 max-w-2xl">
        <span className="eyebrow">عدّل الإعلان</span>
        <h1 className="mt-2 text-balance font-display text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
          بدّل «{listing.title}».
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          عدّل التصاور، الوصف، السعر ولا التوفر. التبديلات تظهر دغيا.
        </p>
      </div>

      <div className="mt-8 max-w-3xl">
        <ListingForm listing={listing} mode="edit" />
      </div>

      <div className="mt-8 max-w-3xl rounded-2xl border border-line bg-white/50 p-4 text-[11px] leading-5 text-muted">
        نصيحة: إذا فمّا كراء مقبول لتواريخ معيّنة، خلّي مدة التوفر واسعة باش تشملهم — الحجوزات
        الموجودة تبقى صحيحة كيف ما كانت.
      </div>
    </div>
  );
}

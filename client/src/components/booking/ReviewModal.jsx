import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import { Textarea } from '../ui/Field.jsx';
import { api } from '../../lib/api.js';
import { useToast } from '../../context/ToastContext.jsx';

export default function ReviewModal({ open, booking, role = 'renter', onClose, onSubmitted }) {
  const { toast } = useToast();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [hover, setHover] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setRating(5);
      setComment('');
      setError('');
    }
  }, [open]);

  async function handleSubmit() {
    if (comment.trim().length < 4) {
      setError('اكتب كلمات على الكراء.');
      return;
    }    setSubmitting(true);
    setError('');
    try {
      await api.post('/reviews', { bookingId: booking.id, rating, comment: comment.trim() });
      toast.success('شكرا — تقييمك تنشر.');
      onSubmitted?.();
      onClose?.();
    } catch (submitError) {
      setError(submitError.message);
      toast.error(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={role === 'owner' ? 'قيّم المستأجر' : 'قيّم صاحب الحاجة'}
      description={booking?.listing?.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            الغي
          </Button>
          <Button loading={submitting} onClick={handleSubmit}>
            انشر التقييم
          </Button>
        </>
      }
    >
      <div className="flex items-center justify-center gap-2 py-2">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= (hover || rating);
          return (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              className="rounded-full p-1 transition hover:scale-110"
              aria-label={`${star} نجوم`}
            >
              <Star
                size={30}
                className={filled ? 'fill-lime text-ink' : 'fill-transparent text-line'}
                strokeWidth={1.6}
              />
            </button>
          );
        })}
      </div>
      <p className="text-center text-xs text-muted">
        {rating === 5
          ? 'ممتاز'
          : rating === 4
            ? 'باهي برشة'
            : rating === 3
              ? 'باهي'
              : rating === 2
                ? 'مقبول'
                : 'ضعيف'}
      </p>

      <label htmlFor="review-comment" className="mt-5 block text-sm font-medium">
        {role === 'owner' ? 'كيفاش كان الكراء؟' : 'تجربتك'}
      </label>
      <Textarea
        id="review-comment"
        value={comment}
        onChange={(event) => {
          setComment(event.target.value);
          setError('');
        }}
        placeholder={
          role === 'owner'
            ? 'رجعت الحاجة في وقتها وفي حالة مليحة؟ كيفاش كان التواصل؟'
            : 'كيفاش كانت الحاجة، التسليم والتواصل مع صاحبها؟'
        }
        className="mt-2"
        maxLength={600}
      />
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>{error ? <span className="text-danger">{error}</span> : 'التقييمات علنية.'}</span>
        <span>{comment.length}/600</span>
      </div>
    </Modal>
  );
}

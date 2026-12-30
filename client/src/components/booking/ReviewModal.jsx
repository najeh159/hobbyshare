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
      setError('Please write a few words about your experience.');
      return;
    }    setSubmitting(true);
    setError('');
    try {
      await api.post('/reviews', { bookingId: booking.id, rating, comment: comment.trim() });
      toast.success('Thank you — your review has been submitted.');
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
      title={role === 'owner' ? 'Rate the Renter' : 'Rate the Listing'}
      description={booking?.listing?.title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={submitting} onClick={handleSubmit}>
            Submit Review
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
              aria-label={`${star} stars`}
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
          ? 'Excellent'
          : rating === 4
            ? 'Very Good'
            : rating === 3
              ? 'Good'
              : rating === 2
                ? 'Fair'
                : 'Poor'}
      </p>

      <label htmlFor="review-comment" className="mt-5 block text-sm font-medium">
        {role === 'owner' ? 'How was the renter?' : 'Your experience'}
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
            ? 'Was the item returned on time and in good condition? How was the communication?'
            : 'How was the item, the delivery, and the communication with the owner?'
        }
        className="mt-2"
        maxLength={600}
      />
      <div className="mt-1 flex justify-between text-xs text-muted">
        <span>{error ? <span className="text-danger">{error}</span> : 'Reviews are public.'}</span>
        <span>{comment.length}/600</span>
      </div>
    </Modal>
  );
}

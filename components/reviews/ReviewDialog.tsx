'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { PartyPopper } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { StarRating } from '@/components/ui/StarRating';
import { Textarea } from '@/components/ui/Input';
import { api, ApiError } from '@/lib/fetcher';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/**
 * "Leave a review" (Feature 10): big tappable stars with labels, optional comment, then a short
 * success state. POST /api/reviews checks the lesson is the student's, completed, and not reviewed yet.
 */
export function ReviewDialog({
  open,
  onOpenChange,
  bookingId,
  tutorName,
  subject,
  onReviewed,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookingId: string;
  tutorName: string;
  subject: string;
  onReviewed: (rating: number) => void;
}) {
  const reduce = useReducedMotion();
  const first = tutorName.split(' ')[0];
  const [rating, setRating] = React.useState(0);
  const [comment, setComment] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setRating(0);
      setComment('');
      setDone(false);
      setError(null);
    }
  }, [open]);

  const submit = async () => {
    if (!rating || sending) return;
    setSending(true);
    setError(null);
    try {
      await api('/api/reviews', { json: { bookingId, rating, comment: comment || undefined } });
      setDone(true);
      onReviewed(rating);
      toast.success(`Thanks! Your review of ${first} is live.`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Could not send your review. Please try again.';
      setError(msg);
      if (err instanceof ApiError && err.code === 'conflict') onReviewed(0); // already reviewed: hide the button
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={done ? 'Thank you!' : `How was your lesson with ${first}?`}
      description={done ? undefined : `${subject}. Your first name, rating and comment will be shown on ${first}'s profile.`}
      footer={
        done ? (
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={sending}>
              Not now
            </Button>
            <Button onClick={submit} disabled={!rating} loading={sending}>
              Submit review
            </Button>
          </>
        )
      }
    >
      {done ? (
        <motion.div
          initial={reduce ? false : { scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 16 }}
          className="flex flex-col items-center gap-3 py-4 text-center"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/15 text-accent">
            <PartyPopper className="h-8 w-8" aria-hidden />
          </span>
          <StarRating value={rating} size={22} />
          <p className="text-sm text-muted">Your review helps other students choose well.</p>
        </motion.div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-1">
            <StarRating value={rating} onChange={setRating} size={36} />
            <p className="h-5 text-sm font-medium text-ink" aria-live="polite">
              {LABELS[rating]}
            </p>
          </div>
          <label className="block text-sm font-medium text-ink" htmlFor="review-comment">
            Comment <span className="font-normal text-muted">(optional)</span>
          </label>
          <Textarea
            id="review-comment"
            value={comment}
            maxLength={1000}
            onChange={(e) => setComment(e.target.value)}
            placeholder={`What did ${first} do well? Anything to improve?`}
          />
          <p className="text-right text-xs text-muted">{comment.length}/1000</p>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}

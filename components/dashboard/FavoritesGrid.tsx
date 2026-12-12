'use client';

import * as React from 'react';
import { Heart, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { TutorCard } from '@/components/search/TutorCard';
import { TutorGridSkeleton } from '@/components/search/TutorCardSkeleton';
import { api, ApiError } from '@/lib/fetcher';
import type { TutorDirectoryRow } from '@/lib/types';

/** Saved tutors (M7). Loads GET /api/favorites; "Remove" is optimistic with rollback. */
export function FavoritesGrid() {
  const [tutors, setTutors] = React.useState<TutorDirectoryRow[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    setError(null);
    api<{ tutors: TutorDirectoryRow[] }>('/api/favorites')
      .then((d) => setTutors(d.tutors))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load your favorites.'));
  }, []);
  React.useEffect(load, [load]);

  const remove = async (t: TutorDirectoryRow) => {
    const before = tutors;
    setTutors((list) => (list ?? []).filter((x) => x.tutor_id !== t.tutor_id));
    try {
      await api(`/api/favorites/${t.tutor_id}`, { method: 'DELETE' });
      toast.success(`Removed ${t.full_name.split(' ')[0]} from favorites`);
    } catch (err) {
      setTutors(before);
      toast.error(err instanceof ApiError ? err.message : 'Could not remove. Please try again.');
    }
  };

  if (error) {
    return (
      <p role="alert" className="rounded-2xl border border-danger/30 bg-danger/5 p-5 text-sm text-ink">
        {error}{' '}
        <button type="button" onClick={load} className="font-medium text-primary underline">
          Try again
        </button>
      </p>
    );
  }
  if (!tutors) return <TutorGridSkeleton count={3} />;
  if (tutors.length === 0) {
    return (
      <EmptyState
        icon={<Heart className="h-6 w-6" />}
        title="No favorites yet"
        description="Tap the heart on a tutor to save them here for later."
        action={
          <Button href="/tutors" leftIcon={<Search className="h-4 w-4" />}>
            Find a tutor
          </Button>
        }
      />
    );
  }
  return (
    <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {tutors.map((t) => (
          <li key={t.tutor_id} className="space-y-2">
            <TutorCard tutor={t} />
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-danger"
              onClick={() => remove(t)}
              leftIcon={<Trash2 className="h-4 w-4" />}
              aria-label={`Remove ${t.full_name} from your favorites list`}
            >
              Remove
            </Button>
          </li>
        ))}
    </ul>
  );
}

'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { Heart } from 'lucide-react';
import { toast } from 'sonner';
import { api, ApiError } from '@/lib/fetcher';
import { cn } from '@/lib/utils';
import type { TutorDirectoryRow } from '@/lib/types';

/**
 * Who is looking, learned from GET /api/favorites (one request per page, shared by every heart):
 * 200 = student/parent (+ their saved tutors), 401 = signed out, 403 = tutor/admin (no heart).
 */
type Viewer = { kind: 'student'; saved: Set<string> } | { kind: 'guest' } | { kind: 'other' };
let viewerPromise: Promise<Viewer> | null = null;
const listeners = new Set<() => void>();

/** Supabase keeps the session in a cookie named `sb-<project>-auth-token` (may be split into .0/.1). */
const hasSessionCookie = () => /(?:^|;\s*)sb-[^=]+-auth-token/.test(document.cookie);

function loadViewer(): Promise<Viewer> {
  // Visitors who are not signed in: no request at all (avoids a 401 on every public page).
  if (!hasSessionCookie()) return Promise.resolve({ kind: 'guest' });
  viewerPromise ??= api<{ tutors: TutorDirectoryRow[] }>('/api/favorites')
    .then((d): Viewer => ({ kind: 'student', saved: new Set(d.tutors.map((t) => t.tutor_id)) }))
    .catch((err): Viewer => {
      if (err instanceof ApiError && err.status === 401) return { kind: 'guest' };
      if (err instanceof ApiError && err.status === 403) return { kind: 'other' };
      viewerPromise = null; // network problem: try again next time
      return { kind: 'guest' };
    });
  return viewerPromise;
}

/** Heart toggle on tutor cards and the profile (Feature 8 extra). Optimistic, with rollback on error. */
export default function FavoriteButton({ tutorId, className }: { tutorId: string; className?: string }) {
  const pathname = usePathname();
  const [viewer, setViewer] = React.useState<Viewer | null>(null);
  const [saved, setSaved] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    const sync = () =>
      loadViewer().then((v) => {
        if (!alive) return;
        setViewer(v);
        setSaved(v.kind === 'student' && v.saved.has(tutorId));
      });
    sync();
    listeners.add(sync); // keep every heart for the same tutor in step
    return () => {
      alive = false;
      listeners.delete(sync);
    };
  }, [tutorId]);

  if (viewer?.kind === 'other') return null; // tutors and admins don't save tutors

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    if (!viewer || viewer.kind === 'guest') {
      window.location.href = `/login?next=${encodeURIComponent(pathname)}`;
      return;
    }
    const next = !saved;
    setSaved(next); // optimistic
    setBusy(true);
    try {
      await api<{ favorited: boolean }>(`/api/favorites/${tutorId}`, { method: next ? 'POST' : 'DELETE' });
      if (next) viewer.saved.add(tutorId);
      else viewer.saved.delete(tutorId);
      listeners.forEach((fn) => fn());
      toast.success(next ? 'Saved to favorites' : 'Removed from favorites');
    } catch (err) {
      setSaved(!next); // roll back
      toast.error(err instanceof ApiError ? err.message : 'Could not update favorites. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from favorites' : 'Save to favorites'}
      title={saved ? 'Remove from favorites' : 'Save to favorites'}
      className={cn(
        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface/90 text-muted shadow-soft backdrop-blur transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
        saved && 'border-accent/40 text-accent',
        className,
      )}
    >
      <Heart
        className={cn('h-5 w-5 transition-transform duration-200 motion-reduce:transition-none', saved && 'scale-110 fill-accent')}
        aria-hidden
      />
    </button>
  );
}

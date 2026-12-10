import { Container } from '@/components/ui/Container';
import { Skeleton } from '@/components/ui/Skeleton';

/** Skeleton shaped like the public profile (hero, sections, booking panel) — no layout jump. */
export default function Loading() {
  return (
    <Container className="grid gap-10 py-8 sm:py-12 lg:grid-cols-[1fr_380px]" aria-busy="true" aria-label="Loading tutor profile">
      <div className="space-y-10">
        <div className="flex flex-col gap-5 sm:flex-row">
          <Skeleton className="h-24 w-24 shrink-0 rounded-full" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-6 w-40 rounded-full" />
            <Skeleton className="h-5 w-full max-w-md" />
            <div className="flex gap-2">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-8 w-40" />
          </div>
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ))}
      </div>
      <Skeleton className="hidden h-80 rounded-2xl lg:block" />
    </Container>
  );
}

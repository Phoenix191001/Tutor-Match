import { Container } from '@/components/ui/Container';
import { Skeleton } from '@/components/ui/Skeleton';
import { TutorGridSkeleton } from '@/components/search/TutorCardSkeleton';

/** Shown while /tutors renders on the server (e.g. on a slow network). */
export default function TutorsLoading() {
  return (
    <Container className="py-10 sm:py-12" aria-busy="true">
      <span className="sr-only">Loading tutors…</span>
      <div className="mb-8 space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <Skeleton className="h-4 w-full max-w-xl" />
      </div>
      <Skeleton className="h-14 w-full rounded-2xl" />
      <div className="mt-3 hidden gap-3 sm:grid sm:grid-cols-2">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
      <div className="mt-8 flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-44" />
      </div>
      <div className="mt-5">
        <TutorGridSkeleton />
      </div>
    </Container>
  );
}

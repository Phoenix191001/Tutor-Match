import type { Metadata } from 'next';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { TutorSearch } from '@/components/search/TutorSearch';
import { createClient } from '@/lib/supabase/server';
import { searchTutors } from '@/lib/search';
import { parseSearchParams } from '@/lib/validation/search';
import type { TutorSearchResult } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Find a tutor',
  description: 'Search tutors by subject, name, country or city — online or in person.',
};

/** /tutors — Feature 5 (tutor discovery). First results are rendered on the server. */
export default async function TutorsPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const parsed = parseSearchParams(searchParams);
  let initial: TutorSearchResult | null = null;
  let initialError: string | null = null;
  if (!parsed.ok) {
    initialError = 'That search link looks broken. Clear the filters and try again.';
  } else {
    const result = await searchTutors(createClient(), parsed.data);
    if (result.error) {
      console.error('[tutors] search failed', result.error.code, result.error.message);
      initialError = 'Something went wrong. Please try again.';
    } else {
      initial = result.data;
    }
  }

  // Same string the client builds from useSearchParams(), so it can skip a duplicate first fetch.
  const initialKey = new URLSearchParams(
    Object.entries(searchParams).flatMap(([k, v]) =>
      v === undefined ? [] : (Array.isArray(v) ? v : [v]).map((x) => [k, x] as [string, string]),
    ),
  ).toString();

  return (
    <Container className="py-10 sm:py-12">
      <PageHeader
        eyebrow="Find a tutor"
        title="Who would you like to learn with?"
        description="Search by subject, tutor name or city. Every badge shows whether an admin has reviewed the tutor's documents."
      />
      <TutorSearch initial={initial} initialError={initialError} initialKey={initialKey} />
    </Container>
  );
}

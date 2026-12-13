import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/PageHeader';
import { FavoritesGrid } from '@/components/dashboard/FavoritesGrid';
import { requirePageRole } from '@/lib/auth';

export const metadata: Metadata = { title: 'Favorites' };

/** /dashboard/favorites — tutors the student saved with the heart button. */
export default async function FavoritesPage() {
  await requirePageRole(['student', 'parent'], '/dashboard/favorites');
  return (
    <div>
      <PageHeader title="Favorites" description="Tutors you saved. Open a profile to request a lesson." />
      <FavoritesGrid />
    </div>
  );
}

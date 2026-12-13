import type { Metadata } from 'next';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { SubjectDirectory } from '@/components/subjects/SubjectDirectory';
import { SUBJECT_GROUPS, ALL_CATALOG_SUBJECTS } from '@/lib/subjectCatalog';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'All subjects',
  description:
    'Every subject on TutorMatch: O Level, A Level, Matric, Intermediate, university courses, entry-test prep, languages and skills.',
};

export const dynamic = 'force-dynamic';

/** /subjects — full subject directory grouped by level. */
export default async function SubjectsPage() {
  const { data } = await createClient().from('subjects').select('id, name');
  const rows = (data ?? []) as { id: number; name: string }[];
  const ids = Object.fromEntries(rows.map((s) => [s.name, s.id]));

  // Subjects that exist in the database but not in the catalog still get listed.
  const extras = rows.map((s) => s.name).filter((n) => !ALL_CATALOG_SUBJECTS.includes(n)).sort();
  const groups = extras.length
    ? [...SUBJECT_GROUPS, { id: 'more', title: 'More subjects', blurb: 'Other subjects tutors teach.', subjects: extras }]
    : SUBJECT_GROUPS;

  return (
    <Container className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Subjects"
        title="Every subject, every level"
        description={`${ALL_CATALOG_SUBJECTS.length}+ subjects from Matric and O Level to university, entry tests and languages. Pick one to see tutors who teach it.`}
      />
      <SubjectDirectory groups={groups} ids={ids} />
    </Container>
  );
}

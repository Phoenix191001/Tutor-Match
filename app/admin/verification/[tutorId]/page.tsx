import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import { notFound } from 'next/navigation';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { DecisionBar } from '@/components/admin/DecisionBar';
import { formatMoney } from '@/lib/format';

const DocumentViewer = dynamic(() => import('@/components/admin/DocumentViewer').then((m) => m.DocumentViewer), {
  loading: () => <Skeleton className="h-96 w-full" />,
});
import { VERIFICATION_COPY } from '@/lib/constants';
import { requirePageRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { Profile, TutorDocument, TutorProfile, Verification } from '@/lib/types';

export const metadata: Metadata = { title: 'Review tutor', robots: { index: false } };

/** /admin/verification/[tutorId] — tutor summary, document viewer and the decision bar. */
export default async function AdminVerificationDetailPage({ params }: { params: { tutorId: string } }) {
  await requirePageRole(['admin'], `/admin/verification/${params.tutorId}`);
  const supabase = createClient();

  const [tp, profile, verification, subjects, documents] = await Promise.all([
    supabase.from('tutor_profiles').select('*').eq('tutor_id', params.tutorId).maybeSingle(),
    supabase.from('profiles').select('*').eq('id', params.tutorId).maybeSingle(),
    supabase.from('verifications').select('*').eq('tutor_id', params.tutorId).maybeSingle(),
    supabase.from('tutor_subjects').select('subjects(name)').eq('tutor_id', params.tutorId),
    supabase.from('documents').select('*').eq('tutor_id', params.tutorId).order('created_at', { ascending: false }),
  ]);

  if (!tp.data || !profile.data || !verification.data) notFound();

  const tutor = tp.data as TutorProfile;
  const person = profile.data as Profile;
  const status = (verification.data as Verification).status;
  const subjectNames = (subjects.data ?? [])
    .map((s) => (s as unknown as { subjects: { name: string } | null }).subjects?.name)
    .filter((n): n is string => !!n);

  const docs = (documents.data ?? []) as TutorDocument[];
  const withSignedUrls = await Promise.all(
    docs.map(async (doc) => {
      const { data: signed } = await supabase.storage.from('verification-docs').createSignedUrl(doc.storage_path, 300);
      return { ...doc, signedUrl: signed?.signedUrl ?? '' };
    }),
  );

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Review tutor" description="Verify identity, qualifications and police certificate before approving." />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-6">
          <Card>
            <CardBody className="space-y-4">
              <div className="flex items-center gap-3">
                <Avatar src={person.avatar_url} name={person.full_name} size="lg" />
                <div>
                  <p className="font-display text-xl text-ink">{person.full_name}</p>
                  <Badge tone={VERIFICATION_COPY[status].tone}>{VERIFICATION_COPY[status].label}</Badge>
                </div>
              </div>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Location</dt>
                  <dd className="text-ink">{[tutor.city, tutor.country].filter(Boolean).join(', ') || '—'}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Fee</dt>
                  <dd className="text-ink">{formatMoney(tutor.hourly_fee, tutor.currency)} / hour</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Subjects</dt>
                  <dd className="max-w-[60%] text-right text-ink">{subjectNames.join(', ') || '—'}</dd>
                </div>
              </dl>
              {tutor.headline && <p className="text-sm text-ink">{tutor.headline}</p>}
              {tutor.bio && <p className="text-sm text-muted">{tutor.bio}</p>}
            </CardBody>
          </Card>
          <DecisionBar tutorId={params.tutorId} currentStatus={status} />
        </div>
        <DocumentViewer documents={withSignedUrls} />
      </div>
    </div>
  );
}

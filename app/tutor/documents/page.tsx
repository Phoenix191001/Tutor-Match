import type { Metadata } from 'next';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { DocumentsManager } from '@/components/documents/DocumentsManager';
import { requirePageRole } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import type { TutorDocument, Verification } from '@/lib/types';

export const metadata: Metadata = { title: 'Documents', robots: { index: false } };

/** /tutor/documents — upload identity/qualification documents and submit for admin review. */
export default async function TutorDocumentsPage() {
  const { user } = await requirePageRole(['tutor'], '/tutor/documents');
  const supabase = createClient();

  const [documents, verification] = await Promise.all([
    supabase.from('documents').select('*').eq('tutor_id', user.id).order('created_at', { ascending: false }),
    supabase.from('verifications').select('*').eq('tutor_id', user.id).maybeSingle(),
  ]);

  if (documents.error || !verification.data) {
    return (
      <EmptyState
        title="We could not load your documents"
        description="Please try again in a moment."
        action={<Button href="/tutor/documents">Try again</Button>}
      />
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Tutor"
        title="Documents"
        description="Upload the documents below so an admin can verify your profile. This is a document review, not a government background check."
      />
      <DocumentsManager
        userId={user.id}
        initialDocuments={documents.data as TutorDocument[]}
        initialVerification={verification.data as Verification}
      />
    </div>
  );
}

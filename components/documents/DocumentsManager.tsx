'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Circle, Lock, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Modal } from '@/components/ui/Modal';
import { DOC_TYPES } from '@/lib/constants';
import { api } from '@/lib/fetcher';
import { missingRequiredDocs } from '@/lib/validation/documents';
import type { TutorDocument, Verification, VerificationStatus } from '@/lib/types';
import { DocumentCard } from './DocumentCard';
import { StatusTimeline } from './StatusTimeline';

const RETENTION_TEXT =
  'Documents are stored privately and used only to verify your identity and qualifications. ' +
  'You can delete any document before it is submitted for review. On request, or when your ' +
  'account is closed, all your documents are permanently deleted from storage.';

export function DocumentsManager({
  userId,
  initialDocuments,
  initialVerification,
}: {
  userId: string;
  initialDocuments: TutorDocument[];
  initialVerification: Verification;
}) {
  const router = useRouter();
  const [documents, setDocuments] = React.useState(initialDocuments);
  const [verification, setVerification] = React.useState(initialVerification);
  const [consent, setConsent] = React.useState(false);
  const [howWeHandle, setHowWeHandle] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const status: VerificationStatus = verification.status;
  const locked = status === 'pending';
  const presentTypes = documents.map((d) => d.doc_type);
  const missing = missingRequiredDocs(presentTypes);
  const canSubmit = missing.length === 0 && consent && !locked;

  function byType(type: string) {
    return documents.find((d) => d.doc_type === type) ?? null;
  }

  async function handleSubmit() {
    setSubmitting(true);
    try {
      const res = await api<{ verification: Verification }>('/api/tutor/verification/submit', { method: 'POST' });
      setVerification(res.verification);
      toast.success('Submitted for review — we’ll notify you.');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit for review.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardBody className="flex gap-4">
          <Lock className="h-6 w-6 shrink-0 text-primary" aria-hidden />
          <div className="space-y-1.5">
            <p className="text-sm text-ink">
              Your documents are private. Only authorized TutorMatch admins can open them. Students only ever see a
              status badge. We use them only to review your profile.
            </p>
            <button
              type="button"
              className="text-sm font-medium text-primary underline underline-offset-4"
              onClick={() => setHowWeHandle(true)}
            >
              How we handle documents
            </button>
          </div>
        </CardBody>
      </Card>

      {status === 'rejected' && verification.note && (
        <Card className="border-danger/30 bg-danger/5">
          <CardBody className="flex gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0 text-danger" aria-hidden />
            <p className="text-sm text-ink">
              <span className="font-medium">Needs attention:</span> {verification.note}
            </p>
          </CardBody>
        </Card>
      )}

      {locked && (
        <Card className="border-warning/30 bg-warning/5">
          <CardBody>
            <p className="text-sm text-ink">
              In review — we usually respond within a couple of working days. We&rsquo;ll notify you.
            </p>
          </CardBody>
        </Card>
      )}

      <StatusTimeline status={status} />

      <Card>
        <CardBody>
          <Checkbox
            id="doc-consent"
            checked={consent}
            disabled={locked}
            onChange={(e) => setConsent(e.target.checked)}
            label="I consent to TutorMatch admins reviewing the documents I upload for verification."
          />
          {!consent && !locked && (
            <p className="mt-2 text-xs text-muted">Tick this box to enable the upload areas below.</p>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        {DOC_TYPES.map((d) => (
          <DocumentCard
            key={d.value}
            userId={userId}
            docType={d.value}
            label={d.label}
            help={d.help}
            required={d.required}
            document={byType(d.value)}
            disabled={locked}
            consentGiven={consent}
            onUploaded={(doc) => setDocuments((prev) => [doc, ...prev.filter((p) => p.doc_type !== doc.doc_type)])}
            onRemoved={(id) => setDocuments((prev) => prev.filter((p) => p.id !== id))}
          />
        ))}
      </div>

      <p className="text-sm text-muted">Outside Pakistan? Upload the equivalent official document from your country.</p>

      <Card>
        <CardBody className="space-y-4">
          <h3 className="font-medium text-ink">Requirements</h3>
          <ul className="space-y-1.5 text-sm">
            {['Identity', 'Police certificate', 'Academic or professional'].map((label, i) => {
              const done = !missing.includes(
                i === 0 ? 'Identity document' : i === 1 ? 'Police character certificate' : 'Academic or professional qualification',
              );
              return (
                <li key={label} className="flex items-center gap-2 text-ink">
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
                  ) : (
                    <Circle className="h-4 w-4 text-muted" aria-hidden />
                  )}
                  {label}
                </li>
              );
            })}
          </ul>

          <Button onClick={handleSubmit} loading={submitting} disabled={!canSubmit}>
            Submit for review
          </Button>
          {status !== 'unsubmitted' && (
            <Badge tone={status === 'verified' ? 'success' : status === 'pending' ? 'warning' : 'neutral'}>
              Status: {status.replace('_', ' ')}
            </Badge>
          )}
        </CardBody>
      </Card>

      <Modal open={howWeHandle} onOpenChange={setHowWeHandle} title="How we handle documents" description={RETENTION_TEXT} />
    </div>
  );
}

'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Select, Textarea } from '@/components/ui/Input';
import { api } from '@/lib/fetcher';
import { REJECTION_TEMPLATES } from '@/lib/validation/admin';
import type { Verification, VerificationStatus } from '@/lib/types';

const CHECKLIST = [
  'Name matches across documents',
  'Identity document is valid',
  'Police certificate is from the relevant authority',
  'Qualification matches subjects taught',
];

/** Review checklist (UI aid only, not persisted) + the verify/reject decision bar. */
export function DecisionBar({ tutorId, currentStatus }: { tutorId: string; currentStatus: VerificationStatus }) {
  const router = useRouter();
  const [checked, setChecked] = React.useState<boolean[]>(CHECKLIST.map(() => false));
  const [note, setNote] = React.useState('');
  const [confirm, setConfirm] = React.useState<'verified' | 'rejected' | null>(null);
  const [saving, setSaving] = React.useState(false);

  async function decide(decision: 'verified' | 'rejected') {
    setSaving(true);
    try {
      await api<{ verification: Verification }>(`/api/admin/verification/${tutorId}/decision`, {
        method: 'POST',
        json: { decision, note: decision === 'rejected' ? note : undefined },
      });
      toast.success(decision === 'verified' ? 'Marked verified' : 'Rejected with a note');
      setConfirm(null);
      router.push('/admin/verification');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save that decision.');
    } finally {
      setSaving(false);
    }
  }

  const rejectReady = note.trim().length >= 10;

  return (
    <Card>
      <CardBody className="space-y-4">
        <h3 className="font-display text-lg text-ink">Review checklist</h3>
        <ul className="space-y-2">
          {CHECKLIST.map((label, i) => (
            <Checkbox
              key={label}
              id={`check-${i}`}
              label={label}
              checked={checked[i]}
              onChange={(e) =>
                setChecked((prev) => prev.map((c, idx) => (idx === i ? e.target.checked : c)))
              }
            />
          ))}
        </ul>

        <div className="space-y-2">
          <label htmlFor="reject-note" className="text-sm font-medium text-ink">
            Rejection note (required to reject)
          </label>
          <Select
            aria-label="Use a template"
            className="h-10"
            onChange={(e) => {
              if (e.target.value) setNote(e.target.value);
              e.target.value = '';
            }}
          >
            <option value="">Use a template…</option>
            {REJECTION_TEMPLATES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
          <Textarea
            id="reject-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Explain what needs fixing (min 10 characters)…"
            rows={3}
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setConfirm('verified')} disabled={currentStatus !== 'pending'}>
            Mark verified
          </Button>
          <Button variant="danger" onClick={() => setConfirm('rejected')} disabled={currentStatus !== 'pending' || !rejectReady}>
            Reject
          </Button>
        </div>
      </CardBody>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirm === 'verified' ? 'Mark this tutor verified?' : 'Reject this submission?'}
        description={
          confirm === 'verified'
            ? 'The tutor will see the "Documents reviewed" badge and get a notification.'
            : 'The tutor will see your note and can fix and resubmit.'
        }
        confirmLabel={confirm === 'verified' ? 'Mark verified' : 'Reject'}
        tone={confirm === 'rejected' ? 'danger' : 'primary'}
        loading={saving}
        onConfirm={() => {
          if (confirm) void decide(confirm);
        }}
      />
    </Card>
  );
}

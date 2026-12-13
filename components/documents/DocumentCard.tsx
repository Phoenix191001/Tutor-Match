'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { FileText, RefreshCcw, Trash2, UploadCloud } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { api } from '@/lib/fetcher';
import { ALLOWED_DOC_MIME } from '@/lib/constants';
import { fileSize } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { DocType, TutorDocument } from '@/lib/types';
import { checkDocFile, deleteDocFile, uploadDocFile } from './documentUpload';

const REQUIRED_LABEL: Record<string, string> = { always: 'Required', one_of: 'One of these required', optional: 'Optional' };

export function DocumentCard({
  userId,
  docType,
  label,
  help,
  required,
  document,
  disabled,
  consentGiven,
  onUploaded,
  onRemoved,
}: {
  userId: string;
  docType: DocType;
  label: string;
  help: string;
  required: 'always' | 'one_of' | 'optional';
  document: TutorDocument | null;
  disabled: boolean;
  consentGiven: boolean;
  onUploaded: (doc: TutorDocument) => void;
  onRemoved: (id: string) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [confirmRemove, setConfirmRemove] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);

  const uploadDisabled = disabled || !consentGiven;

  async function handleFile(file: File | undefined) {
    if (!file || uploadDisabled) return;
    const problem = checkDocFile(file);
    if (problem) return void toast.error(problem);
    setUploading(true);
    let storagePath: string | null = null;
    const replacing = document;
    try {
      storagePath = await uploadDocFile(userId, docType, file);
      const doc = await api<{ document: TutorDocument }>('/api/tutor/documents', {
        json: {
          docType,
          storagePath,
          originalName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          consent: true,
        },
      });
      if (replacing) {
        await api(`/api/tutor/documents/${replacing.id}`, { method: 'DELETE' }).catch(() => {});
      }
      onUploaded(doc.document);
      toast.success(`${label} uploaded`);
    } catch (err) {
      if (storagePath) await deleteDocFile(storagePath).catch(() => {});
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    if (!document) return;
    setRemoving(true);
    try {
      await api(`/api/tutor/documents/${document.id}`, { method: 'DELETE' });
      onRemoved(document.id);
      toast.success(`${label} removed`);
      setConfirmRemove(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove that document.');
    } finally {
      setRemoving(false);
    }
  }

  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-medium text-ink">{label}</h3>
            <p className="text-sm text-muted">{help}</p>
          </div>
          <Badge tone={required === 'always' ? 'primary' : 'neutral'}>{REQUIRED_LABEL[required]}</Badge>
        </div>

        {document ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-primary" aria-hidden />
              <div className="min-w-0">
                <p className="truncate text-sm text-ink">{document.original_name}</p>
                <p className="text-xs text-muted">
                  {fileSize(document.size_bytes)} · uploaded {new Date(document.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
            {!disabled && (
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<RefreshCcw className="h-4 w-4" aria-hidden />}
                  loading={uploading}
                  disabled={!consentGiven}
                  title={consentGiven ? undefined : 'Tick the consent checkbox above to upload documents.'}
                  onClick={() => inputRef.current?.click()}
                >
                  Replace
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<Trash2 className="h-4 w-4" aria-hidden />}
                  onClick={() => setConfirmRemove(true)}
                >
                  Remove
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploadDisabled) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void handleFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              'flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors',
              dragging ? 'border-primary bg-primary/5' : 'border-line',
              uploadDisabled && 'opacity-60',
            )}
          >
            <UploadCloud className="h-6 w-6 text-primary" aria-hidden />
            <p className="text-sm text-ink">
              Drag a file here or{' '}
              <button
                type="button"
                className="font-medium text-primary underline underline-offset-4 disabled:cursor-not-allowed disabled:no-underline"
                onClick={() => inputRef.current?.click()}
                disabled={uploadDisabled || uploading}
              >
                browse
              </button>
            </p>
            <p className="text-xs text-muted">
              {consentGiven ? 'PDF, JPG or PNG · up to 5 MB' : 'Tick the consent checkbox above to enable uploads.'}
            </p>
            {uploading && (
              <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={`Uploading ${label}`}>
                <div className="h-full w-1/3 animate-pulse rounded-full bg-primary" />
              </div>
            )}
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={[...ALLOWED_DOC_MIME, '.pdf'].join(',')}
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          disabled={uploadDisabled}
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </CardBody>

      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title={`Remove ${label}?`}
        description="You can upload it again any time before you submit for review."
        confirmLabel="Remove"
        tone="danger"
        loading={removing}
        onConfirm={handleRemove}
      />
    </Card>
  );
}

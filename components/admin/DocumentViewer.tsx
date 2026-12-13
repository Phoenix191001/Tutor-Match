'use client';

import * as React from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import { Card, CardBody } from '@/components/ui/Card';
import { DOC_TYPES } from '@/lib/constants';
import { fileSize } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { TutorDocument } from '@/lib/types';

type SignedDocument = TutorDocument & { signedUrl: string };

const LABEL = new Map(DOC_TYPES.map((d) => [d.value, d.label]));

/** Document list + inline viewer. Signed URLs are valid 5 minutes (issued server-side). */
export function DocumentViewer({ documents }: { documents: SignedDocument[] }) {
  const [activeId, setActiveId] = React.useState<string | null>(documents[0]?.id ?? null);
  const active = documents.find((d) => d.id === activeId) ?? null;

  if (documents.length === 0) {
    return <p className="text-sm text-muted">This tutor has not uploaded any documents yet.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {documents.map((doc) => (
          <button
            key={doc.id}
            type="button"
            onClick={() => setActiveId(doc.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
              doc.id === activeId ? 'border-primary bg-primary/10 text-primary' : 'border-line bg-surface text-ink hover:bg-surface-2',
            )}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden />
            {LABEL.get(doc.doc_type) ?? doc.doc_type}
          </button>
        ))}
      </div>

      {active && (
        <Card>
          <CardBody className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{active.original_name}</p>
                <p className="text-xs text-muted">{fileSize(active.size_bytes)}</p>
              </div>
              <a
                href={active.signedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline underline-offset-4"
              >
                Open in new tab <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            </div>
            <div className="overflow-hidden rounded-xl border border-line bg-surface-2">
              {active.mime_type === 'application/pdf' ? (
                <object data={active.signedUrl} type="application/pdf" className="h-[70vh] w-full" aria-label={active.original_name}>
                  <p className="p-4 text-sm text-muted">
                    Your browser cannot preview PDFs inline. <a href={active.signedUrl} className="text-primary underline">Open it directly</a>.
                  </p>
                </object>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL, next/image would need a remote pattern for it
                <img src={active.signedUrl} alt={active.original_name} className="max-h-[70vh] w-full object-contain" />
              )}
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

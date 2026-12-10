'use client';

import * as React from 'react';
import { ImageUp, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { MAX_AVATAR_MB } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { AVATAR_TYPES, checkAvatarFile, uploadAvatar } from './avatarUpload';

/**
 * Drag-and-drop (or click) avatar picker. Shows a square-cropped preview at once, uploads the
 * 512×512 WebP, then reports the new public URL through onChange (saved with the form).
 */
export function AvatarDropzone({
  userId,
  name,
  value,
  onChange,
}: {
  userId: string;
  name: string;
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function handle(file: File | undefined) {
    if (!file) return;
    const problem = checkAvatarFile(file);
    if (problem) return void toast.error(problem);
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      onChange(await uploadAvatar(userId, file));
      toast.success('Photo uploaded — save to keep it');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setPreview(null);
      setBusy(false);
    }
  }

  const shown = preview ?? value;

  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative h-24 w-24 shrink-0">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview, not a remote image
          <img src={preview} alt="" className="h-24 w-24 rounded-full object-cover" />
        ) : (
          <Avatar src={shown} name={name || 'You'} size="xl" />
        )}
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-ink/40">
            <Spinner />
          </span>
        )}
      </div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handle(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          'flex min-w-[220px] flex-1 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-colors',
          dragging ? 'border-primary bg-primary/5' : 'border-line',
        )}
      >
        <ImageUp className="h-6 w-6 text-primary" aria-hidden />
        <p className="text-sm text-ink">
          Drag a photo here or{' '}
          <button type="button" className="font-medium text-primary underline underline-offset-4" onClick={() => inputRef.current?.click()} disabled={busy}>
            browse
          </button>
        </p>
        <p className="text-xs text-muted">JPG, PNG or WebP · up to {MAX_AVATAR_MB} MB · cropped to a square</p>
        {value && !busy && (
          <Button variant="ghost" size="sm" leftIcon={<Trash2 className="h-4 w-4" aria-hidden />} onClick={() => onChange(null)}>
            Remove photo
          </Button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={AVATAR_TYPES.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            void handle(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}

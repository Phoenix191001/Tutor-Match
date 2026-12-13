import { MAX_AVATAR_MB } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';

export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/** Returns an error message for an unsuitable file, or null when it is fine. */
export function checkAvatarFile(file: File): string | null {
  if (!AVATAR_TYPES.includes(file.type)) return 'Choose a JPG, PNG or WebP image.';
  if (file.size > MAX_AVATAR_MB * 1024 * 1024) return `Choose an image under ${MAX_AVATAR_MB} MB.`;
  return null;
}

/** Center-crops and resizes an image to 512×512 WebP in the browser. */
export async function toAvatarWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser cannot process images.');
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 512, 512);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
  if (!blob) throw new Error('Could not process that image. Try a JPG or PNG.');
  return blob;
}

/**
 * Resizes and uploads to the public `avatars` bucket at `<uid>/avatar.webp` (storage RLS only
 * allows the user's own folder). Returns the public URL with a cache-busting query.
 */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const problem = checkAvatarFile(file);
  if (problem) throw new Error(problem);
  const blob = await toAvatarWebp(file);
  const supabase = createClient();
  const path = `${userId}/avatar.webp`;
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, blob, { upsert: true, contentType: 'image/webp', cacheControl: '3600' });
  if (error) throw new Error('Upload failed. Please try again.');
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return `${data.publicUrl}?v=${Date.now()}`;
}

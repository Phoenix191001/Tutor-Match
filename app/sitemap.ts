import type { MetadataRoute } from 'next';
import { createClient } from '@/lib/supabase/server';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

/** /sitemap.xml — home, the search page, and every published tutor profile. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createClient();
  const { data } = await supabase.from('tutor_directory').select('tutor_id, created_at');

  const tutorEntries: MetadataRoute.Sitemap = (data ?? []).map((row) => ({
    url: `${SITE_URL}/tutors/${row.tutor_id}`,
    lastModified: row.created_at,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  return [
    { url: SITE_URL, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/tutors`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/subjects`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/how-it-works`, changeFrequency: 'monthly', priority: 0.6 },
    ...tutorEntries,
  ];
}

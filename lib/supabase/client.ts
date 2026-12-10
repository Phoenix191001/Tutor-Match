import { createBrowserClient } from '@supabase/ssr';

/** Browser client. Use ONLY for file uploads and sign-in/out; all data goes through /api routes. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

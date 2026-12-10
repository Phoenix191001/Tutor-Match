import { ok } from '@/lib/api';
import { createClient } from '@/lib/supabase/server';

/** BASIC logout (owner: Saad). Task S2 keeps this contract: POST -> { data: {} }. */
export async function POST() {
  await createClient().auth.signOut();
  return ok({});
}

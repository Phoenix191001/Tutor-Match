import { cache } from 'react';
import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import type { Profile, UserRole } from '@/lib/types';

export function homeForRole(role: UserRole): string {
  if (role === 'tutor') return '/tutor';
  if (role === 'admin') return '/admin/verification';
  return '/dashboard';
}

export const getCurrentUser = cache(async (): Promise<{ user: User; profile: Profile } | null> => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
    if (!profile) return null;
    return { user, profile: profile as Profile };
  } catch {
    return null;
  }
});

export async function requirePageRole(roles: UserRole[], next: string) {
  const current = await getCurrentUser();
  if (!current) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!roles.includes(current.profile.role)) redirect(homeForRole(current.profile.role));
  return current;
}

import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { requirePageRole } from '@/lib/auth';
import { WeeklyAvailabilityPlanner } from '@/components/availability/WeeklyAvailabilityPlanner';
import type { AvailabilitySlot } from '@/lib/types';

export const metadata: Metadata = { title: 'Availability', robots: { index: false } };

export default async function AvailabilityPage() {
  const { user } = await requirePageRole(['tutor'], '/tutor/availability');
  const supabase = createClient();

  const [slotsRes, profileRes] = await Promise.all([
    supabase.from('availability_slots').select('*').eq('tutor_id', user.id),
    supabase.from('tutor_profiles').select('timezone').eq('tutor_id', user.id).maybeSingle(),
  ]);

  if (slotsRes.error) throw slotsRes.error;
  if (profileRes.error) throw profileRes.error;

  return (
    <WeeklyAvailabilityPlanner
      initialSlots={(slotsRes.data ?? []) as AvailabilitySlot[]}
      timezone={profileRes.data?.timezone ?? 'Asia/Karachi'}
    />
  );
}

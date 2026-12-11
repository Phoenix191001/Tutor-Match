import { createClient } from '@/lib/supabase/server';
import { requirePageRole } from '@/lib/auth';
import { WeeklyAvailabilityPlanner } from '@/components/availability/WeeklyAvailabilityPlanner';

export default async function AvailabilityPage() {
  const { user } = await requirePageRole(['tutor'], '/tutor/availability');
  const supabase = createClient();

  const { data: slots, error } = await supabase
    .from('availability_slots')
    .select('*')
    .eq('tutor_id', user.id);

  if (error) throw error;

  return <WeeklyAvailabilityPlanner initialSlots={slots || []} />;
}

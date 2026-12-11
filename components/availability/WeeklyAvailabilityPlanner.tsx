'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { api } from '@/lib/fetcher';
import { dayName } from '@/lib/format';
import type { AvailabilitySlot } from '@/lib/types';
import { cn } from '@/lib/utils';

type SlotInput = { day_of_week: number; start_time: string; end_time: string };

export function WeeklyAvailabilityPlanner({ initialSlots }: { initialSlots: AvailabilitySlot[] }) {
  const router = useRouter();
  const [slots, setSlots] = React.useState<SlotInput[]>(
    initialSlots.map((s) => ({
      day_of_week: s.day_of_week,
      start_time: s.start_time.slice(0, 5),
      end_time: s.end_time.slice(0, 5),
    }))
  );
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const toggleDay = (day: number) => {
    setSlots((prev) => {
      if (prev.some((s) => s.day_of_week === day)) {
        return prev.filter((s) => s.day_of_week !== day);
      }
      return [...prev, { day_of_week: day, start_time: '09:00', end_time: '17:00' }];
    });
  };

  const updateSlot = (day: number, field: 'start_time' | 'end_time', value: string) => {
    setSlots((prev) =>
      prev.map((s) => (s.day_of_week === day ? { ...s, [field]: value } : s))
    );
  };

  const saveAvailability = async () => {
    setIsSubmitting(true);
    try {
      await api('/api/availability', {
        method: 'PUT',
        json: { slots },
      });
      toast.success('Availability saved');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <h2 className="font-display text-xl text-ink">Availability</h2>
          <p className="text-sm text-muted">Set your recurring weekly schedule.</p>
        </CardHeader>
        <CardBody className="space-y-4">
          {[0, 1, 2, 3, 4, 5, 6].map((day) => {
            const slot = slots.find((s) => s.day_of_week === day);
            const enabled = !!slot;

            return (
              <div key={day} className="flex items-center gap-4 py-2">
                <Switch checked={enabled} onCheckedChange={() => toggleDay(day)} />
                <span className="w-24 font-medium text-ink">{dayName(day)}</span>
                {enabled && (
                  <>
                    <Select
                      className="w-32"
                      value={slot.start_time}
                      onChange={(e) => updateSlot(day, 'start_time', e.target.value)}
                    >
                      {Array.from({ length: 48 }).map((_, i) => {
                        const h = Math.floor(i / 2);
                        const m = (i % 2) * 30;
                        const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
                        return <option key={time} value={time}>{time}</option>;
                      })}
                    </Select>
                    <span>to</span>
                    <Select
                      className="w-32"
                      value={slot.end_time}
                      onChange={(e) => updateSlot(day, 'end_time', e.target.value)}
                    >
                      {Array.from({ length: 48 }).map((_, i) => {
                        const h = Math.floor(i / 2);
                        const m = (i % 2) * 30;
                        const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
                        return <option key={time} value={time}>{time}</option>;
                      })}
                    </Select>
                  </>
                )}
              </div>
            );
          })}
        </CardBody>
      </Card>
      <Button loading={isSubmitting} onClick={saveAvailability}>
        Save Availability
      </Button>
    </div>
  );
}

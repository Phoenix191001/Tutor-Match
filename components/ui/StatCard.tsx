import * as React from 'react';
import { Card } from './Card';

export function StatCard({
  label,
  value,
  icon,
  trend,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  trend?: string;
}) {
  return (
    <Card className="flex items-center gap-4 p-5">
      {icon && <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</div>}
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="font-display text-2xl text-ink">{value}</p>
        {trend && <p className="text-xs text-muted">{trend}</p>}
      </div>
    </Card>
  );
}

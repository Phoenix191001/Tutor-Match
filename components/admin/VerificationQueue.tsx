'use client';

import * as React from 'react';
import { Search, ClipboardCheck, Clock3, ShieldCheck, ShieldX } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input, InputGroup } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { StatCard } from '@/components/ui/StatCard';
import { Tabs } from '@/components/ui/Tabs';
import { VERIFICATION_COPY } from '@/lib/constants';
import { api } from '@/lib/fetcher';
import { timeAgo } from '@/lib/format';
import type { TutorProfile, Verification, VerificationStatus } from '@/lib/types';

type QueueItem = {
  tutor: TutorProfile & { full_name: string; avatar_url: string | null };
  verification: Verification;
  documentCount: number;
};
type QueueResponse = { items: QueueItem[]; counts: { pending: number; verified: number; rejected: number } };

const TABS = [
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

export function VerificationQueue() {
  const [tab, setTab] = React.useState<VerificationStatus | 'all'>('pending');
  const [q, setQ] = React.useState('');
  const debouncedQ = useDebounced(q, 300);
  const [data, setData] = React.useState<QueueResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ status: tab, ...(debouncedQ ? { q: debouncedQ } : {}) });
    api<QueueResponse>(`/api/admin/verification?${params}`)
      .then((res) => {
        if (active) setData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, debouncedQ]);

  const tabsWithCounts = TABS.map((t) => ({
    ...t,
    count: t.value === 'all' ? undefined : data?.counts[t.value as 'pending' | 'verified' | 'rejected'],
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Pending" value={data?.counts.pending ?? '—'} icon={<Clock3 className="h-5 w-5" aria-hidden />} />
        <StatCard label="Verified" value={data?.counts.verified ?? '—'} icon={<ShieldCheck className="h-5 w-5" aria-hidden />} />
        <StatCard label="Rejected" value={data?.counts.rejected ?? '—'} icon={<ShieldX className="h-5 w-5" aria-hidden />} />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <Tabs tabs={tabsWithCounts} value={tab} onChange={(v) => setTab(v as VerificationStatus | 'all')} />
      </div>
      <InputGroup icon={<Search className="h-4 w-4" aria-hidden />}>
        <Input
          className="max-w-sm pl-11"
          placeholder="Search by name or city…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search tutors"
        />
      </InputGroup>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState icon={<ClipboardCheck className="h-6 w-6" aria-hidden />} title="Nothing waiting — nice work" />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-line sm:block">
            <table className="w-full text-sm">
              <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3">Tutor</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Docs</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.items.map((item) => (
                  <tr key={item.tutor.tutor_id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={item.tutor.avatar_url} name={item.tutor.full_name} size="sm" />
                        <span className="font-medium text-ink">{item.tutor.full_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {[item.tutor.city, item.tutor.country].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {item.verification.submitted_at ? timeAgo(item.verification.submitted_at) : '—'}
                    </td>
                    <td className="px-4 py-3 text-muted">{item.documentCount}</td>
                    <td className="px-4 py-3">
                      <Badge tone={VERIFICATION_COPY[item.verification.status].tone}>
                        {VERIFICATION_COPY[item.verification.status].label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button href={`/admin/verification/${item.tutor.tutor_id}`} size="sm" variant="secondary">
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 sm:hidden">
            {data.items.map((item) => (
              <Card key={item.tutor.tutor_id}>
                <CardBody className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={item.tutor.avatar_url} name={item.tutor.full_name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{item.tutor.full_name}</p>
                      <p className="truncate text-xs text-muted">
                        {[item.tutor.city, item.tutor.country].filter(Boolean).join(', ') || '—'}
                      </p>
                    </div>
                    <Badge tone={VERIFICATION_COPY[item.verification.status].tone}>
                      {VERIFICATION_COPY[item.verification.status].label}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>{item.verification.submitted_at ? timeAgo(item.verification.submitted_at) : 'Not submitted'}</span>
                    <span>{item.documentCount} document{item.documentCount === 1 ? '' : 's'}</span>
                  </div>
                  <Button href={`/admin/verification/${item.tutor.tutor_id}`} size="sm" variant="secondary" className="w-full">
                    Review
                  </Button>
                </CardBody>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

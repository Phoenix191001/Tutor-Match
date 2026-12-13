'use client';

import * as React from 'react';
import { Crown, Search, ShieldCheck, UserMinus, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input, InputGroup } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { api } from '@/lib/fetcher';
import type { TeamMember } from '@/app/api/admin/team/route';

const ROLE_LABEL: Record<TeamMember['role'], string> = {
  student: 'Student',
  parent: 'Parent',
  tutor: 'Tutor',
  admin: 'Admin',
};

export function AdminTeam({ currentUserId }: { currentUserId: string }) {
  const [q, setQ] = React.useState('');
  const [debouncedQ, setDebouncedQ] = React.useState('');
  const [users, setUsers] = React.useState<TeamMember[] | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [pending, setPending] = React.useState<{ user: TeamMember; makeAdmin: boolean } | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    const id = setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => clearTimeout(id);
  }, [q]);

  const load = React.useCallback(async (query: string) => {
    setLoading(true);
    try {
      const res = await api<{ users: TeamMember[] }>(`/api/admin/team?q=${encodeURIComponent(query)}`);
      setUsers(res.users);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load users.');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load(debouncedQ);
  }, [debouncedQ, load]);

  async function confirmChange() {
    if (!pending) return;
    setSaving(true);
    try {
      await api('/api/admin/team', { json: { userId: pending.user.id, makeAdmin: pending.makeAdmin } });
      toast.success(
        pending.makeAdmin
          ? `${pending.user.full_name || pending.user.email} is now an admin`
          : `${pending.user.full_name || pending.user.email} is no longer an admin`,
      );
      setPending(null);
      await load(debouncedQ);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not change that role.');
    } finally {
      setSaving(false);
    }
  }

  function action(u: TeamMember) {
    if (u.is_super_admin) {
      return (
        <Badge tone="accent" icon={<Crown className="h-3.5 w-3.5" aria-hidden />}>
          Super admin
        </Badge>
      );
    }
    if (u.id === currentUserId) return null;
    if (u.role === 'admin') {
      return (
        <Button size="sm" variant="secondary" leftIcon={<UserMinus className="h-4 w-4" aria-hidden />}
          onClick={() => setPending({ user: u, makeAdmin: false })}>
          Remove admin
        </Button>
      );
    }
    if (u.role === 'tutor') return <span className="text-xs text-muted">Tutors can&apos;t be admins</span>;
    return (
      <Button size="sm" leftIcon={<UserPlus className="h-4 w-4" aria-hidden />}
        onClick={() => setPending({ user: u, makeAdmin: true })}>
        Make admin
      </Button>
    );
  }

  return (
    <div className="space-y-6">
      <InputGroup icon={<Search className="h-4 w-4" aria-hidden />}>
        <Input
          className="max-w-md pl-11"
          placeholder="Search by email or name…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search users"
        />
      </InputGroup>

      {loading && !users ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : !users || users.length === 0 ? (
        <EmptyState icon={<Users className="h-6 w-6" aria-hidden />} title="No users found"
          description="Try a different email or name." />
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {users.map((u) => (
            <li key={u.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-2 truncate font-medium text-ink">
                  {u.full_name || 'No name yet'}
                  {u.id === currentUserId && <span className="text-xs font-normal text-muted">(you)</span>}
                </p>
                <p className="truncate text-sm text-muted">{u.email}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <Badge tone={u.role === 'admin' ? 'primary' : 'neutral'}
                  icon={u.role === 'admin' ? <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> : undefined}>
                  {ROLE_LABEL[u.role]}
                </Badge>
                {action(u)}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">Showing up to 50 users. Admins are listed first.</p>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={pending?.makeAdmin ? 'Make this person an admin?' : 'Remove admin access?'}
        description={
          pending?.makeAdmin
            ? `${pending.user.email} will be able to review tutor documents and see all bookings.`
            : `${pending?.user.email ?? ''} will become a normal student account.`
        }
        confirmLabel={pending?.makeAdmin ? 'Make admin' : 'Remove admin'}
        tone={pending?.makeAdmin ? 'primary' : 'danger'}
        loading={saving}
        onConfirm={confirmChange}
      />
    </div>
  );
}

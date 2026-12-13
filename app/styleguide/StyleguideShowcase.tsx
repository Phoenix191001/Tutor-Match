'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { Download, Heart, Laptop, MapPin, Search, Users } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input, InputGroup, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { StarRating } from '@/components/ui/StarRating';
import { StatCard } from '@/components/ui/StatCard';
import { Switch } from '@/components/ui/Switch';
import { TabPanel, Tabs } from '@/components/ui/Tabs';
import { Tooltip } from '@/components/ui/Tooltip';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { VerifiedBadge } from '@/components/profile/VerifiedBadge';
import type { VerificationStatus } from '@/lib/types';

const BUTTON_VARIANTS = ['primary', 'accent', 'secondary', 'ghost', 'danger'] as const;
const BUTTON_SIZES = ['sm', 'md', 'lg'] as const;
const BADGE_TONES = ['neutral', 'primary', 'success', 'warning', 'danger', 'accent'] as const;
const AVATAR_SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
const VERIFICATION_STATUSES: VerificationStatus[] = ['verified', 'pending', 'rejected', 'unsubmitted'];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-line py-10 first:border-t-0 first:pt-0">
      <h2 className="font-display text-2xl text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function StyleguideShowcase() {
  const [tab, setTab] = React.useState('one');
  const [modalOpen, setModalOpen] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [rating, setRating] = React.useState(3);
  const [segment, setSegment] = React.useState<'online' | 'in_person' | 'both'>('online');
  const [page, setPage] = React.useState(1);
  const [switchOn, setSwitchOn] = React.useState(true);
  const [selected, setSelected] = React.useState(true);

  return (
    <Container className="py-10">
      <PageHeader
        eyebrow="Design system"
        title="Styleguide"
        description="Every primitive, every variant/state, light and dark. This page is the living spec both AIs can open."
        actions={<ThemeToggle />}
      />

      <Section title="Buttons">
        <div className="space-y-6">
          {BUTTON_VARIANTS.map((variant) => (
            <div key={variant} className="flex flex-wrap items-center gap-3">
              <span className="w-20 shrink-0 text-sm font-medium capitalize text-muted">{variant}</span>
              {BUTTON_SIZES.map((size) => (
                <Button key={size} variant={variant} size={size}>
                  Button
                </Button>
              ))}
              <Button variant={variant} loading>
                Loading
              </Button>
              <Button variant={variant} disabled>
                Disabled
              </Button>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Inputs, selects and textarea">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Full name" htmlFor="sg-name" hint="As it appears on your documents.">
            <Input id="sg-name" placeholder="Ayesha Khan" />
          </FormField>
          <FormField label="Email" htmlFor="sg-email" error="Enter a valid email address.">
            <Input id="sg-email" invalid defaultValue="not-an-email" />
          </FormField>
          <FormField label="City" htmlFor="sg-city">
            <InputGroup icon={<MapPin className="h-4 w-4" aria-hidden />}>
              <Input id="sg-city" className="pl-11" placeholder="Lahore" />
            </InputGroup>
          </FormField>
          <FormField label="Country" htmlFor="sg-country">
            <Select id="sg-country" defaultValue="Pakistan">
              <option>Pakistan</option>
              <option>United Arab Emirates</option>
              <option>United Kingdom</option>
            </Select>
          </FormField>
          <FormField label="Bio" htmlFor="sg-bio" className="sm:col-span-2" hint="Max 2000 characters.">
            <Textarea id="sg-bio" placeholder="Cambridge-trained Maths tutor with 6 years of experience…" />
          </FormField>
        </div>
      </Section>

      <Section title="Checkbox, switch and segmented control">
        <div className="flex flex-wrap items-center gap-8">
          <Checkbox id="sg-check" checked={selected} onChange={(e) => setSelected(e.target.checked)} label="I agree to the terms" />
          <div className="flex items-center gap-3">
            <Switch checked={switchOn} onCheckedChange={setSwitchOn} aria-label="Show profile in search" />
            <span className="text-sm text-ink">Show profile in search</span>
          </div>
          <SegmentedControl
            options={[
              { value: 'online', label: 'Online', icon: <Laptop className="h-4 w-4" aria-hidden /> },
              { value: 'in_person', label: 'In person', icon: <MapPin className="h-4 w-4" aria-hidden /> },
              { value: 'both', label: 'Both', icon: <Users className="h-4 w-4" aria-hidden /> },
            ]}
            value={segment}
            onChange={setSegment}
          />
        </div>
      </Section>

      <Section title="Cards">
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <p className="font-medium text-ink">Static card</p>
            </CardHeader>
            <CardBody>
              <p className="text-sm text-muted">Shadow-soft, no hover motion.</p>
            </CardBody>
            <CardFooter>
              <Button size="sm" variant="secondary">
                Action
              </Button>
            </CardFooter>
          </Card>
          <Card interactive className="cursor-pointer">
            <CardBody>
              <p className="font-medium text-ink">Interactive card</p>
              <p className="text-sm text-muted">Lifts on hover (try it).</p>
            </CardBody>
          </Card>
        </div>
      </Section>

      <Section title="Badges and VerifiedBadge">
        <div className="flex flex-wrap gap-2">
          {BADGE_TONES.map((tone) => (
            <Badge key={tone} tone={tone}>
              {tone}
            </Badge>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          {VERIFICATION_STATUSES.map((status) => (
            <VerifiedBadge key={status} status={status} />
          ))}
        </div>
      </Section>

      <Section title="Chips">
        <div className="flex flex-wrap gap-2">
          <Chip>Default</Chip>
          <Chip selected>Selected</Chip>
          <Chip selected removable onRemove={() => toast('Chip removed')}>
            Removable
          </Chip>
        </div>
      </Section>

      <Section title="Avatars">
        <div className="flex flex-wrap items-end gap-4">
          {AVATAR_SIZES.map((size) => (
            <Avatar key={size} name="Ayesha Khan" size={size} />
          ))}
          <Avatar name="No Image Fallback" size="lg" />
        </div>
      </Section>

      <Section title="Skeletons and spinner">
        <div className="flex flex-wrap items-center gap-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-20 w-40" />
          </div>
          <Spinner size="sm" />
          <Spinner size="md" />
          <Spinner size="lg" />
        </div>
      </Section>

      <Section title="Empty state">
        <EmptyState
          icon={<Search className="h-6 w-6" aria-hidden />}
          title="Nothing here yet"
          description="This is what an empty list looks like across the app."
          action={<Button size="sm">Try again</Button>}
        />
      </Section>

      <Section title="Star rating">
        <div className="flex flex-wrap items-center gap-8">
          <StarRating value={4.5} showValue />
          <StarRating value={rating} onChange={setRating} showValue />
        </div>
      </Section>

      <Section title="Tabs">
        <Tabs tabs={[{ value: 'one', label: 'Overview' }, { value: 'two', label: 'Details', count: 3 }]} value={tab} onChange={setTab}>
          <TabPanel value="one">
            <p className="text-sm text-muted">Overview panel content.</p>
          </TabPanel>
          <TabPanel value="two">
            <p className="text-sm text-muted">Details panel content.</p>
          </TabPanel>
        </Tabs>
      </Section>

      <Section title="Tooltip">
        <Tooltip content="This is a helpful tooltip.">
          <Button variant="secondary">Hover or focus me</Button>
        </Tooltip>
      </Section>

      <Section title="Modal, confirm dialog and bottom sheet">
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setModalOpen(true)}>Open modal</Button>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Open confirm dialog
          </Button>
          <Button variant="secondary" onClick={() => setSheetOpen(true)}>
            Open bottom sheet
          </Button>
        </div>
        <Modal open={modalOpen} onOpenChange={setModalOpen} title="Example modal" description="A short description under the title.">
          <p className="text-sm text-ink">Modal body content goes here.</p>
        </Modal>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Delete this item?"
          description="This cannot be undone."
          confirmLabel="Delete"
          tone="danger"
          onConfirm={() => {
            toast.success('Confirmed');
          }}
        />
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen} title="Filters" footer={<Button className="w-full">Apply</Button>}>
          <p className="text-sm text-muted">Sheet content — bottom sheet on mobile, right drawer on desktop.</p>
        </Sheet>
      </Section>

      <Section title="Pagination">
        <Pagination page={page} pageCount={5} onChange={setPage} />
      </Section>

      <Section title="Stat cards">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Pending requests" value={4} icon={<Users className="h-5 w-5" aria-hidden />} />
          <StatCard label="Average rating" value="4.8" trend="12 reviews" icon={<Heart className="h-5 w-5" aria-hidden />} />
          <StatCard label="Downloads" value="1.2k" icon={<Download className="h-5 w-5" aria-hidden />} />
        </div>
      </Section>

      <Section title="Toasts">
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => toast('Neutral toast')}>Default</Button>
          <Button variant="secondary" onClick={() => toast.success('Saved successfully')}>
            Success
          </Button>
          <Button variant="danger" onClick={() => toast.error('Something went wrong')}>
            Error
          </Button>
        </div>
      </Section>
    </Container>
  );
}

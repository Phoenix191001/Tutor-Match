'use client';

import * as React from 'react';
import { Star } from 'lucide-react';
import { Chip } from '@/components/ui/Chip';
import { Input, Select } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Switch } from '@/components/ui/Switch';
import { PriceRange, priceLabel } from '@/components/search/PriceRange';
import { COUNTRIES, LEVELS } from '@/lib/constants';
import { levelLabel } from '@/lib/format';
import type { EducationLevel, SessionMode } from '@/lib/types';

/** Everything the filter panel controls. The URL query string is where these live. */
export type FilterValues = {
  mode: '' | SessionMode;
  level: '' | EducationLevel;
  minFee: number | null;
  maxFee: number | null;
  minRating: 0 | 3 | 4;
  verifiedOnly: boolean;
  country: string;
  city: string;
};

export const EMPTY_FILTERS: FilterValues = {
  mode: '',
  level: '',
  minFee: null,
  maxFee: null,
  minRating: 0,
  verifiedOnly: false,
  country: '',
  city: '',
};

const num = (v: string | null) => (v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

export function filtersFromParams(p: URLSearchParams): FilterValues {
  const mode = p.get('mode');
  const level = p.get('level');
  const rating = Number(p.get('minRating'));
  return {
    mode: mode === 'online' || mode === 'in_person' ? mode : '',
    level: LEVELS.some((l) => l.value === level) ? (level as EducationLevel) : '',
    minFee: num(p.get('minFee')),
    maxFee: num(p.get('maxFee')),
    minRating: rating >= 4 ? 4 : rating >= 3 ? 3 : 0,
    verifiedOnly: p.get('verifiedOnly') === 'true',
    country: p.get('country') ?? '',
    city: p.get('city') ?? '',
  };
}

/** Filter values -> URL params (null removes the param). */
export function filtersToParams(f: Partial<FilterValues>): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  if ('mode' in f) out.mode = f.mode || null;
  if ('level' in f) out.level = f.level || null;
  if ('minFee' in f) out.minFee = f.minFee ? String(f.minFee) : null;
  if ('maxFee' in f) out.maxFee = f.maxFee !== null && f.maxFee !== undefined ? String(f.maxFee) : null;
  if ('minRating' in f) out.minRating = f.minRating ? String(f.minRating) : null;
  if ('verifiedOnly' in f) out.verifiedOnly = f.verifiedOnly ? 'true' : null;
  if ('country' in f) out.country = f.country || null;
  if ('city' in f) out.city = f.city?.trim() || null;
  return out;
}

export type ActiveFilter = { key: string; label: string; clear: Partial<FilterValues> };

/** One removable chip per active filter, in panel order. */
export function activeFilters(f: FilterValues): ActiveFilter[] {
  const list: ActiveFilter[] = [];
  if (f.mode) list.push({ key: 'mode', label: f.mode === 'online' ? 'Online' : 'In person', clear: { mode: '' } });
  if (f.level) list.push({ key: 'level', label: levelLabel(f.level), clear: { level: '' } });
  if (f.minFee !== null || f.maxFee !== null)
    list.push({ key: 'fee', label: priceLabel(f.minFee, f.maxFee), clear: { minFee: null, maxFee: null } });
  if (f.country) list.push({ key: 'country', label: f.country, clear: { country: '' } });
  if (f.city) list.push({ key: 'city', label: f.city, clear: { city: '' } });
  if (f.minRating) list.push({ key: 'rating', label: `${f.minRating}★ and up`, clear: { minRating: 0 } });
  if (f.verifiedOnly) list.push({ key: 'verified', label: 'Documents reviewed', clear: { verifiedOnly: false } });
  return list;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3 border-b border-line pb-5 last:border-0 last:pb-0">
      <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">{title}</legend>
      {children}
    </fieldset>
  );
}

// Workaround for the kit Select losing bg-surface (see TutorSearch.tsx).
const KIT_SELECT_BG = '[background-color:rgb(var(--surface))]';

/**
 * Advanced filters (Feature 6). Fully controlled: shows `values`, reports changes with `onChange`.
 * The same panel is used live in the desktop sidebar and as a draft inside the mobile sheet.
 */
export function FiltersPanel({
  values,
  onChange,
}: {
  values: FilterValues;
  onChange: (patch: Partial<FilterValues>) => void;
}) {
  return (
    <div className="space-y-5">
      <Section title="Teaching mode">
        <SegmentedControl
          className="w-full [&>button]:flex-1 [&>button]:justify-center [&>button]:whitespace-nowrap [&>button]:px-2"
          options={[
            { value: '', label: 'Any' },
            { value: 'online', label: 'Online' },
            { value: 'in_person', label: 'In person' },
          ]}
          value={values.mode}
          onChange={(mode) => onChange({ mode: mode as FilterValues['mode'] })}
        />
      </Section>

      <Section title="Education level">
        <div className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <Chip
              key={l.value}
              selected={values.level === l.value}
              onClick={() => onChange({ level: values.level === l.value ? '' : l.value })}
              className="h-8 px-3 text-xs"
            >
              {l.label}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Hourly fee">
        <PriceRange min={values.minFee} max={values.maxFee} onChange={(minFee, maxFee) => onChange({ minFee, maxFee })} />
      </Section>

      <Section title="Location">
        <label className="block">
          <span className="sr-only">Country</span>
          <Select
            className={KIT_SELECT_BG}
            value={values.country}
            onChange={(e) => onChange({ country: e.target.value })}
          >
            <option value="">Any country</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </label>
        <label className="block">
          <span className="sr-only">City</span>
          <Input
            value={values.city}
            placeholder="City, e.g. Lahore"
            autoComplete="address-level2"
            onChange={(e) => onChange({ city: e.target.value })}
          />
        </label>
      </Section>

      <Section title="Minimum rating">
        <SegmentedControl
          className="w-full [&>button]:flex-1 [&>button]:justify-center [&>button]:whitespace-nowrap [&>button]:px-2"
          options={[
            { value: '0', label: 'Any' },
            { value: '3', label: '3+', icon: <Star className="h-3.5 w-3.5 fill-accent text-accent" aria-hidden /> },
            { value: '4', label: '4+', icon: <Star className="h-3.5 w-3.5 fill-accent text-accent" aria-hidden /> },
          ]}
          value={String(values.minRating)}
          onChange={(v) => onChange({ minRating: Number(v) as FilterValues['minRating'] })}
        />
      </Section>

      <Section title="Verification">
        <label className="flex items-center justify-between gap-3 text-sm text-ink">
          <span>
            Documents reviewed only
            <span className="block text-xs text-muted">An admin reviewed ID, qualification and police certificate.</span>
          </span>
          <Switch
            checked={values.verifiedOnly}
            onCheckedChange={(verifiedOnly) => onChange({ verifiedOnly })}
            aria-label="Documents reviewed only"
          />
        </label>
      </Section>
    </div>
  );
}

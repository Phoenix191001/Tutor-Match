'use client';

import * as React from 'react';
import { Search } from 'lucide-react';
import { Chip } from '@/components/ui/Chip';
import { Input, InputGroup } from '@/components/ui/Input';
import { cn } from '@/lib/utils';
import type { Subject } from '@/lib/types';

/** Searchable multi-select: type to filter, Enter/click to add, chips to remove. */
export function SubjectPicker({
  subjects,
  value,
  onChange,
  max,
  invalid,
  id = 'subjects',
  describedBy,
}: {
  subjects: Subject[];
  value: number[];
  onChange: (ids: number[]) => void;
  max: number;
  invalid?: boolean;
  id?: string;
  describedBy?: string;
}) {
  const [query, setQuery] = React.useState('');
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const listId = `${id}-list`;

  const selected = value.map((v) => subjects.find((s) => s.id === v)).filter(Boolean) as Subject[];
  const full = value.length >= max;
  const options = subjects
    .filter((s) => !value.includes(s.id) && s.name.toLowerCase().includes(query.trim().toLowerCase()))
    .slice(0, 8);

  function add(s: Subject) {
    if (full) return;
    onChange([...value, s.id]);
    setQuery('');
    setActive(0);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, options.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      if (open && options[active]) {
        e.preventDefault();
        add(options[active]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Backspace' && !query && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <InputGroup icon={<Search className="h-4 w-4" aria-hidden />}>
          <Input
            id={id}
            role="combobox"
            aria-expanded={open && options.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && options[active] ? `${listId}-${options[active].id}` : undefined}
            aria-describedby={describedBy}
            className="pl-11"
            placeholder={full ? `Maximum ${max} subjects` : 'Search subjects, e.g. Physics'}
            disabled={full}
            invalid={invalid}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActive(0);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 120)}
            onKeyDown={onKeyDown}
          />
        </InputGroup>
        {open && options.length > 0 && (
          <ul
            id={listId}
            role="listbox"
            className="absolute z-20 mt-2 max-h-64 w-full overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lift"
          >
            {options.map((s, i) => (
              <li
                key={s.id}
                id={`${listId}-${s.id}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => add(s)}
                onMouseEnter={() => setActive(i)}
                className={cn('cursor-pointer rounded-lg px-3 py-2 text-sm text-ink', i === active && 'bg-surface-2')}
              >
                {s.name}
              </li>
            ))}
          </ul>
        )}
      </div>
      {selected.length > 0 ? (
        <div className="flex flex-wrap gap-2" aria-label="Selected subjects">
          {selected.map((s) => (
            <Chip key={s.id} selected removable onRemove={() => onChange(value.filter((v) => v !== s.id))} aria-label={s.name}>
              {s.name}
            </Chip>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted">No subjects yet.</p>
      )}
      <p className="text-xs text-muted" aria-live="polite">
        {value.length} of {max} chosen
      </p>
    </div>
  );
}

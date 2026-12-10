'use client';

import * as React from 'react';
import { useReducedMotion } from 'framer-motion';
import { BookOpen, Search, X } from 'lucide-react';
import { Chip } from '@/components/ui/Chip';
import { api } from '@/lib/fetcher';
import { cn } from '@/lib/utils';
import type { Subject } from '@/lib/types';

const EXAMPLES = ['Mathematics', 'Ayesha', 'Lahore', 'IELTS Preparation', 'Physics'];
const STATIC_PLACEHOLDER = 'Search by subject, tutor name or city';

// Subjects rarely change: fetch them once per page load and share the promise.
let subjectsPromise: Promise<Subject[]> | null = null;
export function loadSubjects(): Promise<Subject[]> {
  subjectsPromise ??= api<{ subjects: Subject[] }>('/api/subjects')
    .then((d) => d.subjects)
    .catch((err) => {
      subjectsPromise = null; // allow a retry next time
      throw err;
    });
  return subjectsPromise;
}

/** Cycles example searches in the placeholder with a soft typing effect (off for reduced motion). */
function useTypewriterPlaceholder(enabled: boolean) {
  const [text, setText] = React.useState(STATIC_PLACEHOLDER);
  React.useEffect(() => {
    if (!enabled) {
      setText(STATIC_PLACEHOLDER);
      return;
    }
    let example = 0;
    let chars = 0;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const word = EXAMPLES[example];
      chars += 1;
      setText(`Try "${word.slice(0, chars)}"`);
      if (chars < word.length) {
        timer = setTimeout(tick, 70);
      } else {
        timer = setTimeout(() => {
          example = (example + 1) % EXAMPLES.length;
          chars = 0;
          tick();
        }, 3000);
      }
    };
    timer = setTimeout(tick, 800);
    return () => clearTimeout(timer);
  }, [enabled]);
  return text;
}

/**
 * The big search field. Free text searches name / headline / subject / city;
 * matching subjects appear as suggestions and become a removable chip when chosen.
 */
export function SearchBox({
  value,
  onChange,
  subject,
  onSelectSubject,
  onClearSubject,
}: {
  value: string;
  onChange: (text: string) => void;
  subject: Subject | null;
  onSelectSubject: (subject: Subject) => void;
  onClearSubject: () => void;
}) {
  const reduce = useReducedMotion();
  const [focused, setFocused] = React.useState(false);
  const placeholder = useTypewriterPlaceholder(!reduce && !focused && !value);
  const [subjects, setSubjects] = React.useState<Subject[]>([]);
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listId = React.useId();

  React.useEffect(() => {
    loadSubjects()
      .then(setSubjects)
      .catch(() => setSubjects([])); // suggestions are optional; search still works
  }, []);

  const term = value.trim().toLowerCase();
  const suggestions = term
    ? subjects.filter((s) => s.name.toLowerCase().includes(term) && s.id !== subject?.id).slice(0, 6)
    : [];
  const showList = open && suggestions.length > 0;

  const choose = (s: Subject) => {
    onSelectSubject(s);
    setOpen(false);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && suggestions.length) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp' && suggestions.length) {
      e.preventDefault();
      setActive((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter' && showList) {
      e.preventDefault();
      choose(suggestions[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Backspace' && !value && subject) {
      onClearSubject();
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Search tutors"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList ? `${listId}-${active}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => {
            setFocused(true);
            setOpen(true);
          }}
          onBlur={() => {
            setFocused(false);
            setOpen(false);
          }}
          onKeyDown={onKeyDown}
          className="h-14 w-full rounded-2xl border border-line bg-surface pl-14 pr-12 text-base text-ink shadow-soft transition-colors placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/40 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onChange('');
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-surface-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {showList && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Matching subjects"
            className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line bg-surface py-1.5 shadow-lift"
          >
            {suggestions.map((s, i) => (
              <li
                key={s.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                // mousedown (not click) so the input's blur doesn't close the list first
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(s);
                }}
                onMouseEnter={() => setActive(i)}
                className={cn(
                  'flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm text-ink',
                  i === active && 'bg-surface-2',
                )}
              >
                <BookOpen className="h-4 w-4 text-primary" aria-hidden />
                <span>{s.name}</span>
                <span className="ml-auto text-xs text-muted">Subject</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {subject && (
        <div className="flex items-center gap-2 text-sm text-muted">
          <span>Subject:</span>
          <Chip selected removable onRemove={onClearSubject} aria-label={`Subject ${subject.name}`}>
            {subject.name}
          </Chip>
        </div>
      )}
    </div>
  );
}

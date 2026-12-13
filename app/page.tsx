import { Suspense } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Atom,
  BookOpen,
  Calculator,
  CalendarCheck,
  Check,
  Code2,
  FileLock2,
  FlaskConical,
  Globe2,
  GraduationCap,
  Languages,
  type LucideIcon,
  MessageSquareQuote,
  Palette,
  PenLine,
  ShieldCheck,
  Star,
  TrendingUp,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { Reveal } from '@/components/ui/Reveal';
import { HeroSearch } from '@/components/home/HeroSearch';
import { FeaturedTutors } from '@/components/home/FeaturedTutors';
import { TutorGridSkeleton } from '@/components/search/TutorCardSkeleton';
import { createClient } from '@/lib/supabase/server';
import type { Subject } from '@/lib/types';

export const dynamic = 'force-dynamic';

const STEPS = [
  { title: 'Pick a subject', text: 'Search for the subject or skill you want to work on — online or in your city.' },
  { title: 'Compare tutors', text: 'Check expertise, hourly fees, reviews and whether their documents were reviewed.' },
  { title: 'Book a lesson', text: 'Choose a free time that works for you. Requesting is free; the tutor confirms.' },
];

const FAQ = [
  {
    q: 'What does “Documents reviewed” mean?',
    a: 'A TutorMatch admin looked at the identity document, a qualification or professional credential, and the police character certificate the tutor uploaded. It is a document review, not a government background check.',
  },
  { q: 'Is it free to request a lesson?', a: 'Yes. Sending a request is free. You agree the fee and payment directly with the tutor — TutorMatch never asks for card details.' },
  { q: 'Can I take lessons online?', a: 'Yes. Many tutors teach online, in person, or both. Use the “Online” filter when you search.' },
  { q: 'Who can see the documents tutors upload?', a: 'Only the tutor and TutorMatch admins. Documents are stored privately; the public only sees the badge.' },
  { q: 'Can I cancel a booking?', a: 'Yes, before the lesson starts, from “My bookings”. The tutor is notified straight away.' },
];

/** Shown first in the subject grid (the rest are reachable through search filters). */
const POPULAR_SUBJECTS = [
  'Mathematics',
  'English',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'IELTS Preparation',
  'Urdu',
  'Programming',
  'Economics',
  'SAT Preparation',
  'Accounting',
];

/** Keyword → icon for the subject tiles; falls back to a book. */
const SUBJECT_ICONS: [RegExp, LucideIcon][] = [
  [/math|algebra|calculus|statistic|account/i, Calculator],
  [/physic/i, Atom],
  [/chem|bio|science/i, FlaskConical],
  [/computer|program|coding|web/i, Code2],
  [/english|writing|literature|urdu/i, PenLine],
  [/ielts|toefl|sat|test|exam|mdcat|ecat/i, GraduationCap],
  [/language|arabic|french|german|chinese/i, Languages],
  [/econ|business|finance/i, TrendingUp],
  [/art|design|music/i, Palette],
  [/geo|history|social|islamiyat|pakistan/i, Globe2],
];
const TILE_TINTS = [
  'bg-primary/10 text-primary',
  'bg-success/10 text-success',
  'bg-accent/10 text-accent',
  'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400',
  'bg-amber-400/20 text-amber-700 dark:text-amber-400',
];
const iconFor = (name: string) => SUBJECT_ICONS.find(([re]) => re.test(name))?.[1] ?? BookOpen;

// The kit's Tailwind config is frozen, so homepage-only animations live here.
const HOME_KEYFRAMES = `
@keyframes tm-float { 0%, 100% { translate: 0 0 } 50% { translate: 0 -10px } }
@keyframes tm-draw { from { stroke-dashoffset: 320 } to { stroke-dashoffset: 0 } }
`;

/** Homepage: Studywell-style hero, live stats, subjects, featured tutors, steps, trust, tutor CTA, FAQ. */
export default async function HomePage() {
  const supabase = createClient();
  const [subjectsRes, tutorsRes, verifiedRes] = await Promise.all([
    supabase.from('subjects').select('id, name').order('name'),
    supabase.from('tutor_directory').select('tutor_id', { count: 'exact', head: true }),
    supabase
      .from('tutor_directory')
      .select('tutor_id', { count: 'exact', head: true })
      .eq('verification_status', 'verified'),
  ]);
  const subjects = (subjectsRes.data ?? []) as Subject[];
  const rank = (name: string) => {
    const i = POPULAR_SUBJECTS.indexOf(name);
    return i === -1 ? POPULAR_SUBJECTS.length : i;
  };
  const featuredSubjects = [...subjects].sort((a, b) => rank(a.name) - rank(b.name)).slice(0, 12);
  const tutorCount = tutorsRes.count ?? 0;
  const stats = [
    { value: tutorCount, label: 'Tutors listed' },
    { value: verifiedRes.count ?? 0, label: 'Documents reviewed' },
    { value: subjects.length, label: 'Subjects' },
  ];

  return (
    <>
      <style>{HOME_KEYFRAMES}</style>

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-surface-2">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-300/25 blur-3xl dark:bg-amber-500/10"
        />
        <Container className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6 text-center lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-primary">
              <Video className="h-3.5 w-3.5" aria-hidden /> Online &amp; in-person lessons
            </p>
            <h1 className="font-display text-5xl leading-[1.05] text-ink sm:text-6xl">
              Find the right tutor
              <br />
              <span className="relative inline-block italic text-primary">
                for the way you learn.
                <svg
                  aria-hidden
                  viewBox="0 0 300 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-3 w-full text-amber-400"
                >
                  <path
                    d="M2 9 C 60 2, 140 2, 298 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray="320"
                    className="animate-[tm-draw_1.1s_ease-out_0.3s_both] motion-reduce:animate-none"
                  />
                </svg>
              </span>
            </h1>
            <p className="mx-auto max-w-xl text-lg text-muted lg:mx-0">
              Search by subject, compare hourly fees, and book a tutor in Pakistan or abroad who fits your goals and
              budget.
            </p>
            <HeroSearch />
          </div>

          {/* Decorative composition (desktop only, hidden from screen readers) */}
          <div aria-hidden className="relative hidden h-[26rem] lg:block">
            <div className="absolute inset-6 rounded-[2.5rem] bg-gradient-to-br from-indigo-700 to-indigo-950 shadow-lift" />
            <div className="absolute inset-6 overflow-hidden rounded-[2.5rem]">
              <div className="absolute -left-10 bottom-0 h-48 w-48 rounded-full bg-white/10" />
              <div className="absolute -right-6 top-8 h-24 w-24 rounded-full bg-amber-300" />
              <BookOpen className="absolute bottom-10 right-10 h-24 w-24 text-white/15" />
            </div>
            <p className="absolute -top-1 left-0 -rotate-6 font-display text-2xl italic text-primary">
              Learn smarter!
            </p>

            <div className="absolute left-12 top-16 w-72 animate-[tm-float_6s_ease-in-out_infinite] rounded-2xl border border-line bg-surface p-4 shadow-lift motion-reduce:animate-none">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary">
                  AK
                </span>
                <div>
                  <p className="font-semibold text-ink">Maths · O Level</p>
                  <p className="text-xs text-muted">Lahore · Online &amp; in person</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1 text-sm text-ink">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> 4.9{' '}
                <span className="text-muted">(84 reviews)</span>
              </div>
              <div className="mt-3 flex gap-1.5">
                {['Algebra', 'Calculus', 'Stats'].map((t) => (
                  <span key={t} className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div
              className="absolute bottom-14 right-2 w-60 animate-[tm-float_6s_ease-in-out_infinite] rounded-2xl border border-line bg-surface p-4 shadow-lift motion-reduce:animate-none"
              style={{ animationDelay: '1.5s' }}
            >
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <CalendarCheck className="h-4 w-4 text-primary" /> Pick a time
              </p>
              <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-xs">
                {['4:00', '5:00', '6:30'].map((t, i) => (
                  <span
                    key={t}
                    className={
                      i === 1
                        ? 'rounded-lg bg-primary py-1.5 font-medium text-primary-ink'
                        : 'rounded-lg border border-line py-1.5 text-ink'
                    }
                  >
                    {t} pm
                  </span>
                ))}
              </div>
            </div>

            <div className="absolute bottom-2 left-6 flex items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 shadow-soft">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-success/15 text-success">
                <Check className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-xs font-semibold text-ink">Documents reviewed</span>
                <span className="block text-[11px] text-muted">by TutorMatch admins</span>
              </span>
            </div>
          </div>
        </Container>
      </section>

      {/* ---------- Live stats ---------- */}
      {tutorCount > 0 && (
        <section className="border-b border-line bg-surface">
          <Container>
            <dl className="grid grid-cols-3 divide-x divide-line py-6 text-center">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse px-2">
                  <dt className="text-xs uppercase tracking-wider text-muted">{s.label}</dt>
                  <dd className="font-display text-3xl text-ink sm:text-4xl">{s.value}</dd>
                </div>
              ))}
            </dl>
          </Container>
        </section>
      )}

      {/* ---------- Browse by subject ---------- */}
      {subjects.length > 0 && (
        <section id="subjects" className="scroll-mt-20 py-14 sm:py-20">
          <Container>
            <SectionHeading
              title="Browse by subject"
              text="Find help with a class, a new skill, or your next exam."
              href="/tutors"
              cta="Explore subjects"
            />
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {featuredSubjects.map((s, i) => {
                const Icon = iconFor(s.name);
                return (
                  <li key={s.id}>
                    <Link
                      href={`/tutors?subjectId=${s.id}`}
                      className="group flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-soft"
                    >
                      <span
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${TILE_TINTS[i % TILE_TINTS.length]}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="text-sm font-medium text-ink group-hover:text-primary">{s.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Container>
        </section>
      )}

      {/* ---------- Featured tutors ---------- */}
      <section className="bg-surface-2 py-14 sm:py-20">
        <Container>
          <SectionHeading
            title="Meet a few of our tutors"
            text="Compare expertise, student reviews and fees before you book."
            href="/tutors?verifiedOnly=true"
            cta="View all tutors"
          />
          <div className="mt-8">
            <Suspense fallback={<TutorGridSkeleton />}>
              <FeaturedTutors />
            </Suspense>
          </div>
        </Container>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how-it-works" className="scroll-mt-20 py-14 sm:py-20">
        <Container>
          <SectionHeading title="How it works" text="From your first search to your first lesson." />
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ title, text }, i) => (
              <li key={title}>
                <Reveal delay={i * 0.08} className="relative h-full overflow-hidden rounded-2xl bg-surface-2 p-6">
                  <span
                    aria-hidden
                    className="absolute -right-2 -top-6 font-display text-8xl italic text-primary/10"
                  >
                    {i + 1}
                  </span>
                  <span className="text-xs font-semibold tracking-widest text-primary">0{i + 1}</span>
                  <h3 className="mt-2 font-sans text-lg font-semibold text-ink">{title}</h3>
                  <p className="mt-1.5 text-sm text-muted">{text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* ---------- Trust (honest wording) ---------- */}
      <section className="py-6 sm:py-10">
        <Container>
          <Reveal className="grid gap-8 rounded-3xl border border-line bg-surface p-6 shadow-soft sm:p-10 lg:grid-cols-2">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">Why TutorMatch</p>
              <h2 className="font-display text-3xl text-ink sm:text-4xl">
                Trust you can <span className="italic text-primary">check.</span>
              </h2>
              <p className="text-muted">
                Before a tutor gets the green <strong className="text-ink">Documents reviewed</strong> badge, an admin
                checks three things they upload:
              </p>
              <ul className="space-y-2.5 text-sm text-ink">
                {[
                  'An identity document (CNIC, passport or national ID)',
                  'An academic qualification or professional credential',
                  'A police character certificate',
                ].map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
                      <Check className="h-3.5 w-3.5" aria-hidden />
                    </span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-4 text-sm text-muted">
              {[
                {
                  Icon: FileLock2,
                  text: 'Documents stay private — only the tutor and TutorMatch admins can open them. Everyone else sees just the badge.',
                },
                {
                  Icon: MessageSquareQuote,
                  text: 'Reviews come only from students who completed a lesson, one per lesson.',
                },
                {
                  Icon: ShieldCheck,
                  text: 'Requesting a lesson is free. You agree the fee directly with the tutor — we never ask for card details.',
                },
              ].map(({ Icon, text }) => (
                <p key={text} className="flex gap-3 rounded-2xl bg-surface-2 p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="self-center">{text}</span>
                </p>
              ))}
              <p className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-4 text-ink">
                <strong>Please note:</strong> this is a document review, not a government background check. Meet new
                tutors safely and trust your judgement.
              </p>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* ---------- For tutors ---------- */}
      <section className="py-14 sm:py-20">
        <Container>
          <Reveal className="relative flex flex-col items-start gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 to-indigo-950 p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-12">
            <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" />
            <div aria-hidden className="absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-amber-300/20" />
            <div className="relative">
              <h2 className="font-display text-3xl sm:text-4xl">
                Teach what you <span className="italic text-amber-300">know.</span>
              </h2>
              <p className="mt-2 max-w-xl text-white/85">
                List your subjects, set your own hourly fee and hours, get your documents reviewed, and reach students
                looking for your expertise.
              </p>
            </div>
            <Button
              href="/register?role=tutor"
              variant="secondary"
              size="lg"
              className="relative border-transparent bg-white text-indigo-700 hover:bg-white/90"
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden />}
            >
              Create a tutor listing
            </Button>
          </Reveal>
        </Container>
      </section>

      {/* ---------- FAQ ---------- */}
      <section id="faq" className="scroll-mt-20 pb-10">
        <Container className="max-w-3xl">
          <h2 className="text-center font-display text-3xl text-ink sm:text-4xl">Questions</h2>
          <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-surface">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
                  {f.q}
                  <span aria-hidden className="text-xl text-primary transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2 text-sm text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}

function SectionHeading({ title, text, href, cta }: { title: string; text: string; href?: string; cta?: string }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <Reveal>
        <h2 className="font-display text-3xl text-ink sm:text-4xl">{title}</h2>
        <p className="mt-1.5 text-muted">{text}</p>
      </Reveal>
      {href && cta && (
        <Button
          href={href}
          variant="secondary"
          size="sm"
          className="self-start text-primary sm:self-auto"
          rightIcon={<ArrowRight className="h-4 w-4" aria-hidden />}
        >
          {cta}
        </Button>
      )}
    </div>
  );
}

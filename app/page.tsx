import { Suspense } from 'react';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarCheck, FileLock2, MessageSquareQuote, Search, ShieldCheck, Sparkles, Star } from 'lucide-react';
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
  { Icon: Search, title: 'Search', text: 'Find tutors by subject, level, city or online — compare fees, reviews and teaching style.' },
  { Icon: CalendarCheck, title: 'Compare & request', text: 'Pick a free time that suits you. Requesting is free; the tutor confirms.' },
  { Icon: Star, title: 'Learn & review', text: 'Take your lesson, then leave an honest review to help the next student.' },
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

// The kit's Tailwind config is frozen, so the two homepage-only animations live here.
const HOME_KEYFRAMES = `
@keyframes tm-grow { from { transform: scaleX(0) } to { transform: scaleX(1) } }
@keyframes tm-float { 0%, 100% { translate: 0 0 } 50% { translate: 0 -10px } }
`;

/** Homepage (M7): search hero, how it works, featured tutors, honest trust section, subjects, FAQ. */
export default async function HomePage() {
  const { data } = await createClient().from('subjects').select('id, name').order('name');
  const subjects = (data ?? []) as Subject[];

  return (
    <>
      <style>{HOME_KEYFRAMES}</style>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_15%_-10%,rgb(var(--primary)/0.18),transparent),radial-gradient(40rem_24rem_at_95%_10%,rgb(var(--accent)/0.14),transparent)]"
        />
        <Container className="grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-6 text-center lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 text-xs font-medium text-muted">
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden /> Tutors in Pakistan and abroad
            </p>
            <h1 className="font-display text-5xl leading-[1.05] text-ink sm:text-6xl">
              Find.{' '}
              <span className="relative inline-block">
                Verify.
                <span
                  aria-hidden
                  className="absolute -bottom-1 left-0 h-[0.18em] w-full origin-left animate-[tm-grow_0.9s_ease-out_0.3s_both] rounded-full bg-primary/70 motion-reduce:animate-none"
                />
              </span>{' '}
              Learn.
            </h1>
            <p className="mx-auto max-w-xl text-lg text-muted lg:mx-0">
              Book trusted tutors in Pakistan and abroad — online or at home.
            </p>
            <HeroSearch />
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted lg:justify-start">
              <li className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-success" aria-hidden /> Documents reviewed by admins</li>
              <li className="inline-flex items-center gap-1.5"><FileLock2 className="h-4 w-4 text-primary" aria-hidden /> Private by design</li>
              <li className="inline-flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-accent" aria-hidden /> Free to request</li>
            </ul>
          </div>

          {/* Decorative mini cards (desktop only, CSS animation, hidden from screen readers) */}
          <div aria-hidden className="relative hidden h-[22rem] lg:block">
            {[
              { name: 'Maths · O Level', meta: 'Lahore · Online & in person', rating: '4.9', cls: 'left-4 top-2 rotate-[-4deg]', delay: '0s' },
              { name: 'IELTS Preparation', meta: 'Online · Evenings', rating: '4.8', cls: 'right-0 top-28 rotate-[3deg]', delay: '1.2s' },
              { name: 'Computer Science', meta: 'Karachi · Online', rating: '5.0', cls: 'left-12 bottom-0 rotate-[-2deg]', delay: '2.4s' },
            ].map((c) => (
              <div
                key={c.name}
                className={`absolute w-64 animate-[tm-float_6s_ease-in-out_infinite] rounded-2xl border border-line bg-surface p-4 shadow-lift motion-reduce:animate-none ${c.cls}`}
                style={{ animationDelay: c.delay }}
              >
                <div className="flex items-center gap-3">
                  <span className="h-10 w-10 rounded-full bg-primary/15" />
                  <div>
                    <p className="font-display text-ink">{c.name}</p>
                    <p className="text-xs text-muted">{c.meta}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-xs text-success"><ShieldCheck className="h-3 w-3" /> Documents reviewed</span>
                  <span className="text-ink">★ {c.rating}</span>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how-it-works" className="scroll-mt-20 py-12 sm:py-16">
        <Container>
          <Reveal>
            <h2 className="text-center font-display text-3xl text-ink sm:text-4xl">How it works</h2>
          </Reveal>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map(({ Icon, title, text }, i) => (
              <li key={title}>
                <Reveal delay={i * 0.08} className="h-full rounded-2xl border border-line bg-surface p-6 shadow-soft">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" aria-hidden /></span>
                    <span className="font-display text-sm text-muted">Step {i + 1}</span>
                  </div>
                  <h3 className="mt-4 font-display text-xl text-ink">{title}</h3>
                  <p className="mt-1.5 text-sm text-muted">{text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* ---------- Featured tutors ---------- */}
      <section className="py-12 sm:py-16">
        <Container>
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-3xl text-ink sm:text-4xl">Featured tutors</h2>
              <p className="mt-1 text-muted">Top-rated tutors whose documents an admin has reviewed.</p>
            </div>
            <Link href="/tutors?verifiedOnly=true" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              See all tutors <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <Suspense fallback={<TutorGridSkeleton />}>
            <FeaturedTutors />
          </Suspense>
        </Container>
      </section>

      {/* ---------- Trust (honest wording) ---------- */}
      <section className="py-12 sm:py-16">
        <Container>
          <Reveal className="grid gap-8 rounded-3xl border border-line bg-surface-2 p-6 sm:p-10 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 className="font-display text-3xl text-ink">Why TutorMatch</h2>
              <p className="text-muted">
                Before a tutor gets the green <strong className="text-ink">Documents reviewed</strong> badge, an admin checks three things they upload:
              </p>
              <ul className="space-y-2 text-sm text-ink">
                <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> An identity document (CNIC, passport or national ID)</li>
                <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> An academic qualification or professional credential</li>
                <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden /> A police character certificate</li>
              </ul>
            </div>
            <div className="space-y-4 text-sm text-muted">
              <p className="flex gap-3"><FileLock2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /> Documents stay private — only the tutor and TutorMatch admins can open them. Everyone else sees just the badge.</p>
              <p className="flex gap-3"><MessageSquareQuote className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /> Reviews come only from students who completed a lesson, one per lesson.</p>
              <p className="rounded-xl border border-line bg-surface p-4 text-ink">
                <strong>Please note:</strong> this is a document review, not a government background check. Meet new tutors safely and trust your judgement.
              </p>
            </div>
          </Reveal>
        </Container>
      </section>

      {/* ---------- Browse by subject ---------- */}
      {subjects.length > 0 && (
        <section className="py-12 sm:py-16">
          <Container>
            <h2 className="font-display text-3xl text-ink sm:text-4xl">Browse by subject</h2>
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {subjects.map((s) => (
                <li key={s.id}>
                  <Link
                    href={`/tutors?subjectId=${s.id}`}
                    className="flex min-h-[48px] items-center rounded-xl border border-line bg-surface px-4 text-sm text-ink transition-colors hover:border-primary hover:text-primary"
                  >
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {/* ---------- For tutors ---------- */}
      <section className="py-12 sm:py-16">
        <Container>
          <Reveal className="flex flex-col items-start gap-5 rounded-3xl bg-primary p-8 text-primary-ink sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div>
              <h2 className="font-display text-3xl">Teach on TutorMatch</h2>
              <p className="mt-1 opacity-90">Create your profile, get your documents reviewed, set your hours.</p>
            </div>
            <Button href="/register?role=tutor" variant="accent" size="lg">
              Become a tutor
            </Button>
          </Reveal>
        </Container>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h2 className="text-center font-display text-3xl text-ink sm:text-4xl">Questions</h2>
          <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-surface">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
                  {f.q}
                  <span aria-hidden className="text-xl text-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      {/* ---------- Final CTA ---------- */}
      <section className="pb-20 pt-8">
        <Container className="text-center">
          <h2 className="font-display text-3xl text-ink sm:text-4xl">Ready to start learning?</h2>
          <p className="mt-2 text-muted">It takes a minute to find a tutor and send a free request.</p>
          <div className="mt-6 flex justify-center">
            <Button href="/tutors" size="lg" variant="accent">
              Find a tutor
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}

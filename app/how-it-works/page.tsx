import type { Metadata } from 'next';
import { ArrowRight, CalendarCheck, Check, FileLock2, MessageSquareQuote, Search, ShieldCheck, Star, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';

export const metadata: Metadata = {
  title: 'How it works',
  description: 'How TutorMatch works for students and tutors, what “Documents reviewed” means, and common questions.',
};

const STUDENT_STEPS = [
  { Icon: Search, title: 'Pick a subject', text: 'Search by subject, level or city — online or in person. Filter by fee, rating and teaching mode.' },
  { Icon: UserCheck, title: 'Compare tutors', text: 'Read profiles, reviews and fees, and check whether an admin has reviewed the tutor’s documents.' },
  { Icon: CalendarCheck, title: 'Request a lesson', text: 'Pick a free time from the tutor’s calendar and send a request. It’s free; the tutor confirms.' },
  { Icon: Star, title: 'Learn & review', text: 'Take your lesson, then leave an honest review to help the next student.' },
];

const TUTOR_STEPS = [
  'Create your listing: subjects, levels, fee and where you teach.',
  'Upload your identity, qualification and police character certificate for admin review.',
  'Set your weekly hours so students can only request times you are free.',
  'Accept or decline requests, teach, and collect reviews.',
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
  { q: 'Who can leave a review?', a: 'Only a student who completed a lesson with that tutor — one review per lesson.' },
];

/** /how-it-works — full explanation for students and tutors, trust details and FAQ. */
export default function HowItWorksPage() {
  return (
    <Container className="space-y-16 py-10 sm:py-14">
      <PageHeader
        eyebrow="How it works"
        title="From your first search to your first lesson"
        description="TutorMatch connects students with tutors in Pakistan and abroad. Here is how it works on both sides."
      />

      <section aria-labelledby="students">
        <h2 id="students" className="font-display text-3xl text-ink">
          For <span className="italic text-primary">students</span>
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STUDENT_STEPS.map(({ Icon, title, text }, i) => (
            <li key={title} className="relative overflow-hidden rounded-2xl bg-surface-2 p-6">
              <span aria-hidden className="absolute -right-2 -top-6 font-display text-8xl italic text-primary/10">
                {i + 1}
              </span>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-4 font-sans text-lg font-semibold text-ink">
                <span className="mr-1 text-xs font-semibold tracking-widest text-primary">0{i + 1}</span> {title}
              </h3>
              <p className="mt-1.5 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
        <Button href="/tutors" className="mt-6" rightIcon={<ArrowRight className="h-4 w-4" aria-hidden />}>
          Find a tutor
        </Button>
      </section>

      <section aria-labelledby="tutors" className="grid gap-8 rounded-3xl border border-line bg-surface p-6 shadow-soft sm:p-10 lg:grid-cols-2">
        <div>
          <h2 id="tutors" className="font-display text-3xl text-ink">
            For <span className="italic text-primary">tutors</span>
          </h2>
          <ol className="mt-6 space-y-3">
            {TUTOR_STEPS.map((t, i) => (
              <li key={t} className="flex gap-3 text-sm text-ink">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-ink">
                  {i + 1}
                </span>
                {t}
              </li>
            ))}
          </ol>
          <Button
            href="/register?role=tutor"
            variant="secondary"
            className="mt-6 text-primary"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden />}
          >
            Create a tutor listing
          </Button>
        </div>
        <div className="space-y-4 text-sm text-muted">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Documents reviewed badge</p>
          <ul className="space-y-2.5 text-ink">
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
          {[
            { Icon: FileLock2, text: 'Documents stay private — only the tutor and TutorMatch admins can open them.' },
            { Icon: MessageSquareQuote, text: 'Reviews come only from students who completed a lesson.' },
            { Icon: ShieldCheck, text: 'We never ask for card details. You agree the fee directly with the tutor.' },
          ].map(({ Icon, text }) => (
            <p key={text} className="flex gap-3 rounded-2xl bg-surface-2 p-4">
              <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
              {text}
            </p>
          ))}
          <p className="rounded-xl border border-amber-400/50 bg-amber-400/10 p-4 text-ink">
            <strong>Please note:</strong> this is a document review, not a government background check. Meet new tutors
            safely and trust your judgement.
          </p>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-title" className="mx-auto max-w-3xl scroll-mt-24">
        <h2 id="faq-title" className="text-center font-display text-3xl text-ink sm:text-4xl">
          Questions
        </h2>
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
      </section>
    </Container>
  );
}

import { CalendarCheck, Lock, ShieldCheck } from 'lucide-react';
import { Container } from '@/components/ui/Container';

const TRUST = [
  { icon: ShieldCheck, text: 'Tutor documents reviewed by a TutorMatch admin' },
  { icon: Lock, text: 'Private documents — the public only sees a status badge' },
  { icon: CalendarCheck, text: 'Book online or in-person lessons in minutes' },
];

/** Shared shell for /login, /register, /forgot-password and /reset-password. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <Container className="py-8 sm:py-12">
      <div className="grid overflow-hidden rounded-3xl border border-line bg-surface shadow-soft lg:min-h-[640px] lg:grid-cols-2">
        {/* Left: calm illustrated panel (desktop only) */}
        <aside className="relative hidden overflow-hidden bg-primary p-10 text-primary-ink lg:flex lg:flex-col lg:justify-between" aria-hidden>
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 400 640" preserveAspectRatio="xMidYMid slice">
            <circle cx="340" cy="90" r="120" className="fill-accent" opacity="0.9" />
            <circle cx="60" cy="560" r="150" fill="currentColor" opacity="0.07" />
            <rect x="200" y="380" width="220" height="220" rx="48" fill="currentColor" opacity="0.06" transform="rotate(18 310 490)" />
            <path d="M0 300 C 120 250, 220 360, 400 290" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" fill="none" />
            <path d="M0 340 C 140 290, 240 400, 400 330" stroke="currentColor" strokeOpacity="0.1" strokeWidth="2" fill="none" />
          </svg>
          <p className="relative font-display text-xl">TutorMatch</p>
          <div className="relative space-y-8">
            <blockquote className="font-display text-4xl leading-tight xl:text-5xl">Find. Verify. Learn.</blockquote>
            <ul className="space-y-4">
              {TRUST.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3 text-sm opacity-90">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-ink/10">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="pt-1.5">{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-xs opacity-70">
            Verification is a document review, not a government background check.
          </p>
        </aside>

        {/* Right: the form */}
        <section className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md">{children}</div>
        </section>
      </div>
    </Container>
  );
}

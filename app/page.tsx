import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';

/** PLACEHOLDER home page (owner: Mohsin). Fully replaced in Task M7. */
export default function HomePage() {
  return (
    <Container className="py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">TutorMatch</p>
      <h1 className="mt-3 font-display text-5xl text-ink sm:text-6xl">Find. Verify. Learn.</h1>
      <p className="mx-auto mt-4 max-w-xl text-muted">
        Book trusted tutors in Pakistan and abroad — online or in person.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Button href="/tutors" size="lg" variant="accent">
          Find a tutor
        </Button>
      </div>
    </Container>
  );
}

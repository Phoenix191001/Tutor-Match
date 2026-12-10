import { SearchX } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';

export default function NotFound() {
  return (
    <Container className="py-20">
      <EmptyState
        icon={<SearchX className="h-6 w-6" />}
        title="We couldn't find that page"
        description="The link may be old, or the page may have moved."
        action={<Button href="/tutors">Find a tutor</Button>}
      />
    </Container>
  );
}

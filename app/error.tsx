'use client';

import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { EmptyState } from '@/components/ui/EmptyState';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Container className="py-20">
      <EmptyState
        icon={<TriangleAlert className="h-6 w-6" />}
        title="Something went wrong"
        description="Please try again. If it keeps happening, come back in a few minutes."
        action={<Button onClick={reset}>Try again</Button>}
      />
    </Container>
  );
}

/** PLACEHOLDER (owner: Mohsin). Replaced by the real reviews UI in Task M6. Keep the default export + props. */
export default function ReviewsSection({ tutorId }: { tutorId: string }) {
  return (
    <section id="reviews" data-tutor={tutorId}>
      <h2 className="font-display text-2xl text-ink">Reviews</h2>
      <p className="mt-2 text-sm text-muted">Reviews will appear here.</p>
    </section>
  );
}

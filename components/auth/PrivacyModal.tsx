'use client';

import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'What we collect',
    body: 'Your name, email, password (stored encrypted by our login provider), country and city, and an optional profile photo. Tutors also add teaching details such as subjects, levels, fees and availability.',
  },
  {
    title: 'Why we collect it',
    body: 'To create your account, show tutors to students who are looking for them, and let you request and manage lessons. We never collect payment card details.',
  },
  {
    title: 'Tutor documents',
    body: 'Tutors may upload identity, qualification and police-certificate documents so an admin can review them. These files are private: only the tutor and authorised TutorMatch admins can open them. The public only sees a status badge such as "Documents reviewed". This is a document review, not a government background check.',
  },
  {
    title: 'What is public',
    body: "A published tutor profile shows the tutor's name, photo, teaching details and city or service area — never a home address, email or documents.",
  },
  {
    title: 'Your choices',
    body: 'You can update your details in Settings at any time. Ask us to delete your account and we will remove your data.',
  },
];

/** Short plain-language privacy notice linked from the register form's terms checkbox. */
export function PrivacyModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Terms & privacy"
      description="What TutorMatch keeps about you, and why."
      footer={<Button onClick={() => onOpenChange(false)}>Got it</Button>}
    >
      <div className="space-y-4 text-sm leading-relaxed text-muted">
        {SECTIONS.map((s) => (
          <section key={s.title}>
            <h3 className="mb-1 font-medium text-ink">{s.title}</h3>
            <p>{s.body}</p>
          </section>
        ))}
        <p className="text-xs">
          TutorMatch is a student project for a Web Technologies course. Use the demo responsibly and do not upload
          real personal documents.
        </p>
      </div>
    </Modal>
  );
}

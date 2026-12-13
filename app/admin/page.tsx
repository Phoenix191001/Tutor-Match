import { redirect } from 'next/navigation';
import { requirePageRole } from '@/lib/auth';

export default async function AdminRootPage() {
  await requirePageRole(['admin'], '/admin');
  redirect('/admin/verification');
}

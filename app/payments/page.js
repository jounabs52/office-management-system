import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function PaymentsPage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  // Redirect to payment history
  redirect('/payments/history');
}

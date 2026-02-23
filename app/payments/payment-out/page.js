import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import PaymentOutContent from '@/components/payments/PaymentOutContent';

export default async function PaymentOutPage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar />
      <div className="flex-1 ml-64">
        <PaymentOutContent />
      </div>
    </div>
  );
}

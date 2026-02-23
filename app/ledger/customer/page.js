import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import CustomerLedgerContent from '@/components/ledger/CustomerLedgerContent';

export const metadata = {
  title: 'Customer Ledger',
  description: 'View customer payment ledger'
};

export default async function CustomerLedgerPage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-x-hidden">
      <Sidebar />
      <div className="flex-1 ml-64 overflow-x-hidden">
        <CustomerLedgerContent />
      </div>
    </div>
  );
}

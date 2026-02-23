import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import SupplierLedgerContent from '@/components/ledger/SupplierLedgerContent';

export const metadata = {
  title: 'Supplier Ledger',
  description: 'View supplier payment ledger'
};

export default async function SupplierLedgerPage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-x-hidden">
      <Sidebar />
      <div className="flex-1 ml-64 overflow-x-hidden">
        <SupplierLedgerContent />
      </div>
    </div>
  );
}

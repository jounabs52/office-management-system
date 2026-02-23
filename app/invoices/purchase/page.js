import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import PurchaseInvoiceContent from '@/components/invoices/PurchaseInvoiceContent';

export const metadata = {
  title: 'Purchase Invoices',
  description: 'Manage purchase invoices'
};

export default async function PurchaseInvoicePage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-x-hidden">
      <Sidebar />
      <div className="flex-1 ml-64 overflow-x-hidden">
        <PurchaseInvoiceContent />
      </div>
    </div>
  );
}

import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import SalesInvoiceContent from '@/components/invoices/SalesInvoiceContent';

export const metadata = {
  title: 'Sales Invoices',
  description: 'Manage sales invoices'
};

export default async function SalesInvoicePage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-x-hidden">
      <Sidebar />
      <div className="flex-1 ml-64 overflow-x-hidden">
        <SalesInvoiceContent />
      </div>
    </div>
  );
}

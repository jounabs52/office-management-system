import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default async function VendorsPage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar />
      <div className="flex-1 ml-64 pl-4 pr-6 pt-4 pb-6 md:pl-5 md:pr-8 md:pt-5 md:pb-8">
        <div className="space-y-3 md:space-y-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
              Vendors
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Manage vendor relationships and suppliers
            </p>
          </div>
          <div className="bg-white rounded-xl border border-neutral-200 p-8 text-center">
            <p className="text-neutral-600">Vendors page content coming soon...</p>
          </div>
        </div>
      </div>
    </div>
  );
}

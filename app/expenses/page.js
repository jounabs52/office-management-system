import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import ExpensesContent from '@/components/expenses/ExpensesContent';

export default async function ExpensesPage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-x-hidden">
      <Sidebar />
      <div className="flex-1 ml-64 pr-6 pt-4 pb-6 md:pr-8 md:pt-5 md:pb-8" style={{ overflowX: 'hidden', overflowY: 'visible' }}>
        <ExpensesContent />
      </div>
    </div>
  );
}

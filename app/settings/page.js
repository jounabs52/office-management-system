import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import SettingsContent from '@/components/settings/SettingsContent';

export default async function SettingsPage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-hidden">
      <SettingsContent />
    </div>
  );
}

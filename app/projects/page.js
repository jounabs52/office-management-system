import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import ProjectsContent from '@/components/projects/ProjectsContent';

export default async function ProjectsPage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex overflow-x-hidden">
      <Sidebar />
      <div className="flex-1 ml-64 pr-6 pt-4 pb-6 md:pr-8 md:pt-5 md:pb-8 overflow-x-hidden">
        <ProjectsContent />
      </div>
    </div>
  );
}

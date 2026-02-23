import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import DashboardContent from '@/components/dashboard/DashboardContent';
import { Suspense } from 'react';

// Enable static optimization for faster initial load
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

// Loading component for suspense fallback
function DashboardLoading() {
  return (
    <div className="flex-1 ml-64 pt-4 pb-4 flex items-center justify-center min-h-screen">
      <div className="flex flex-col items-center">
        <div className="relative w-10 h-10">
          <div className="absolute inset-0 rounded-full border-[3px] border-[#018790]/20"></div>
          <svg className="absolute inset-0 w-10 h-10 animate-spin" style={{ animationDuration: '0.6s' }} viewBox="0 0 48 48">
            <circle
              cx="24"
              cy="24"
              r="20"
              fill="none"
              stroke="url(#spinnerGradient)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="80 200"
            />
            <defs>
              <linearGradient id="spinnerGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#018790" stopOpacity="1" />
                <stop offset="100%" stopColor="#018790" stopOpacity="0.1" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-[#018790] animate-pulse"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Fixed Sidebar */}
      <Sidebar />

      {/* Main Content Area - Optimized with no left/right padding, normal top margin */}
      <Suspense fallback={<DashboardLoading />}>
        <div className="flex-1 ml-64 pt-4 pb-4">
          <DashboardContent />
        </div>
      </Suspense>
    </div>
  );
}

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar Skeleton */}
      <div className="fixed left-0 top-0 h-screen w-64 bg-[#018790] shadow-lg">
        <div className="p-4 border-b border-white/10">
          <div className="h-8 bg-white/20 rounded animate-pulse"></div>
        </div>
        <div className="p-4 space-y-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-10 bg-white/10 rounded animate-pulse"></div>
          ))}
        </div>
      </div>

      {/* Main Content Area - Compact with no padding */}
      <div className="flex-1 ml-64 pt-4 pb-4 px-3">
        {/* Header Skeleton */}
        <div className="mb-3">
          <div className="h-7 w-56 bg-gray-200 rounded animate-pulse mb-1"></div>
          <div className="h-3 w-44 bg-gray-200 rounded animate-pulse"></div>
        </div>

        {/* Stats Grid Skeleton - Compact */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm p-3 border border-gray-100">
              <div className="h-3 w-20 bg-gray-200 rounded animate-pulse mb-1"></div>
              <div className="h-6 w-28 bg-gray-200 rounded animate-pulse mb-1"></div>
              <div className="h-2 w-16 bg-gray-200 rounded animate-pulse"></div>
            </div>
          ))}
        </div>

        {/* Charts Skeleton - Compact */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
            <div className="h-5 w-40 bg-gray-200 rounded animate-pulse mb-3"></div>
            <div className="h-48 bg-gray-100 rounded animate-pulse"></div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
            <div className="h-5 w-40 bg-gray-200 rounded animate-pulse mb-3"></div>
            <div className="h-48 bg-gray-100 rounded animate-pulse"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

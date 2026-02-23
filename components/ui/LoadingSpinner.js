'use client';

/**
 * Professional Loading Spinner Component
 * Uses the sidebar theme color #018790
 *
 * Usage:
 * - <LoadingSpinner /> - Full page centered spinner
 * - <LoadingSpinner size="sm" /> - Small spinner
 * - <LoadingSpinner size="lg" /> - Large spinner
 * - <TableLoadingSpinner colSpan={7} /> - For table loading state
 */

export function LoadingSpinner({ size = 'md' }) {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-10 h-10',
    lg: 'w-12 h-12'
  };

  const strokeWidth = size === 'sm' ? 4 : 3;
  const radius = size === 'sm' ? 18 : 20;

  return (
    <div className="relative" style={{ width: size === 'sm' ? 24 : size === 'lg' ? 48 : 40, height: size === 'sm' ? 24 : size === 'lg' ? 48 : 40 }}>
      {/* Outer ring */}
      <div className={`absolute inset-0 rounded-full border-[3px] border-[#018790]/20`}></div>
      {/* Spinning gradient arc */}
      <svg
        className={`absolute inset-0 ${sizeClasses[size]} animate-spin`}
        style={{ animationDuration: '0.7s' }}
        viewBox="0 0 48 48"
      >
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke="url(#spinnerGradient)"
          strokeWidth={strokeWidth}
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
    </div>
  );
}

export function PageLoadingSpinner() {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <LoadingSpinner size="lg" />
    </div>
  );
}

export function TableLoadingSpinner({ colSpan = 1 }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12">
        <div className="flex items-center justify-center">
          <LoadingSpinner size="md" />
        </div>
      </td>
    </tr>
  );
}

export function InlineLoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-4">
      <LoadingSpinner size="sm" />
    </div>
  );
}

export default LoadingSpinner;

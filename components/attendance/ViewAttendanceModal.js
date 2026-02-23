'use client';

import { X, User, Calendar, Clock, Coffee, Timer, FileText, CheckCircle2, XCircle } from 'lucide-react';

export default function ViewAttendanceModal({ isOpen, onClose, attendance }) {
  if (!isOpen || !attendance) return null;

  // Format time
  const formatTime = (dateTimeString) => {
    if (!dateTimeString) return '-';
    const date = new Date(dateTimeString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Format hours as hours and minutes (e.g., "2h 22m" instead of "2.37 hours")
  const formatHours = (hours) => {
    if (hours === null || hours === undefined) return '-';
    const wholeHours = Math.floor(hours);
    const minutes = Math.round((hours - wholeHours) * 60);
    if (wholeHours === 0) return `${minutes} minutes`;
    if (minutes === 0) return `${wholeHours} hours`;
    return `${wholeHours}h ${minutes}m`;
  };

  // Get status badge
  const getStatusBadge = (status) => {
    const statusConfig = {
      present: { bg: 'bg-green-100', text: 'text-green-800', label: 'Present', icon: CheckCircle2 },
      absent: { bg: 'bg-red-100', text: 'text-red-800', label: 'Absent', icon: XCircle },
      leave: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Leave', icon: Calendar },
      half_day: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Half Day', icon: Clock },
    };

    const config = statusConfig[status] || statusConfig.present;
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${config.bg} ${config.text}`}>
        <Icon className="w-4 h-4" />
        {config.label}
      </span>
    );
  };

  // Get arrival badge
  const getArrivalBadge = (arrivalStatus) => {
    if (!arrivalStatus) return <span className="text-neutral-500">-</span>;
    const config = arrivalStatus === 'on_time'
      ? { bg: 'bg-green-100', text: 'text-green-800', label: 'On Time' }
      : { bg: 'bg-red-100', text: 'text-red-800', label: 'Late' };

    return (
      <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  return (
    <>
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div
        className="fixed inset-0 backdrop-blur-sm bg-white/30 flex items-end justify-end z-50"
        onClick={onClose}
      >
        <div
          className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 bg-[#018790] text-white px-6 py-4 flex justify-between items-center z-10 flex-shrink-0">
            <h2 className="text-xl font-semibold">Attendance Details</h2>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {/* Employee Info Card */}
          <div className="bg-[#E6F7F7] rounded-xl p-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#018790] flex items-center justify-center">
                <User className="w-7 h-7 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-neutral-900">
                  {attendance.employees?.first_name} {attendance.employees?.last_name}
                </h3>
                <p className="text-sm text-neutral-600">
                  {attendance.employees?.employee_id || 'N/A'}
                </p>
                <p className="text-sm text-neutral-500">
                  {attendance.employees?.departments?.name || 'No Department'}
                  {attendance.employees?.designations?.name && ` - ${attendance.employees.designations.name}`}
                </p>
              </div>
            </div>
          </div>

          {/* Status and Date */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-neutral-50 rounded-xl p-4">
              <p className="text-xs text-neutral-500 uppercase tracking-wide mb-2">Status</p>
              {getStatusBadge(attendance.status)}
            </div>
            <div className="bg-neutral-50 rounded-xl p-4">
              <p className="text-xs text-neutral-500 uppercase tracking-wide mb-2">Arrival</p>
              {getArrivalBadge(attendance.arrival_status)}
            </div>
          </div>

          {/* Date */}
          <div className="bg-neutral-50 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
                <Calendar className="w-5 h-5 text-[#018790]" />
              </div>
              <div>
                <p className="text-xs text-neutral-500 uppercase tracking-wide">Date</p>
                <p className="text-sm font-medium text-neutral-900">{formatDate(attendance.date)}</p>
              </div>
            </div>
          </div>

          {/* Time Details */}
          <div className="space-y-4 mb-6">
            <h4 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#018790]" />
              Time Details
            </h4>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-neutral-50 rounded-xl p-4">
                <p className="text-xs text-neutral-500 uppercase tracking-wide mb-1">Check In</p>
                <p className="text-lg font-semibold text-neutral-900">
                  {formatTime(attendance.check_in_time)}
                </p>
              </div>
              <div className="bg-neutral-50 rounded-xl p-4">
                <p className="text-xs text-neutral-500 uppercase tracking-wide mb-1">Check Out</p>
                <p className="text-lg font-semibold text-neutral-900">
                  {formatTime(attendance.check_out_time)}
                </p>
              </div>
            </div>

            {/* Break Times */}
            {(attendance.break_start_time || attendance.break_end_time) && (
              <div className="bg-neutral-50 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Coffee className="w-4 h-4 text-neutral-500" />
                  <p className="text-xs text-neutral-500 uppercase tracking-wide">Break Time</p>
                </div>
                <p className="text-sm font-medium text-neutral-900">
                  {formatTime(attendance.break_start_time)} - {formatTime(attendance.break_end_time)}
                </p>
              </div>
            )}
          </div>

          {/* Hours Summary */}
          <div className="space-y-4 mb-6">
            <h4 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
              <Timer className="w-4 h-4 text-[#018790]" />
              Hours Summary
            </h4>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-neutral-50 rounded-xl p-4">
                <p className="text-xs text-neutral-500 uppercase tracking-wide mb-1">Total Hours</p>
                <p className="text-lg font-bold text-neutral-900">
                  {formatHours(attendance.total_hours)}
                </p>
              </div>
              <div className="bg-neutral-50 rounded-xl p-4">
                <p className="text-xs text-neutral-500 uppercase tracking-wide mb-1">Overtime</p>
                <p className={`text-lg font-bold ${attendance.extra_hours > 0 ? 'text-green-600' : 'text-neutral-900'}`}>
                  {attendance.extra_hours > 0 ? `+${formatHours(attendance.extra_hours)}` : '-'}
                </p>
              </div>
            </div>
          </div>

          {/* Remarks */}
          {attendance.remarks && (
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-neutral-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#018790]" />
                Remarks
              </h4>
              <div className="bg-neutral-50 rounded-xl p-4">
                <p className="text-sm text-neutral-700 whitespace-pre-wrap">{attendance.remarks}</p>
              </div>
            </div>
          )}

          {/* Meta Info */}
          <div className="mt-6 pt-6 border-t border-neutral-200">
            <div className="grid grid-cols-2 gap-4 text-xs text-neutral-500">
              <div>
                <p className="uppercase tracking-wide mb-1">Created</p>
                <p>{new Date(attendance.created_at).toLocaleString()}</p>
              </div>
              <div>
                <p className="uppercase tracking-wide mb-1">Last Updated</p>
                <p>{new Date(attendance.updated_at).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-neutral-200 p-4 flex-shrink-0">
          <button
            onClick={onClose}
            className="w-full px-6 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
      </div>
    </>
  );
}

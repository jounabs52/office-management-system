'use client';

import { useState, useEffect } from 'react';
import { X, AlertTriangle, User, Calendar } from 'lucide-react';

export default function DeleteAttendanceModal({ isOpen, onClose, onSuccess, attendance }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setLoading(false);
      setError('');
    }
  }, [isOpen]);

  const handleDelete = async () => {
    if (!attendance) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/attendance/${attendance.id}`, {
        method: 'DELETE',
        priority: 'high', // High priority for faster execution
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete attendance record');
      }

      // Wait for successful database deletion before closing
      await onSuccess(); // Call success handler first to refresh data
      onClose(); // Only close modal after successful deletion from database
    } catch (err) {
      setError(err.message);
      setLoading(false); // Keep modal open on error
    }
  };

  if (!isOpen || !attendance) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex items-center justify-center backdrop-blur-sm bg-white/30">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl mx-4">
        {/* Header */}
        <div className="p-6 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-neutral-900 mb-2">Delete Attendance Record</h2>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 pb-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
              {error}
            </div>
          )}

          <p className="text-neutral-600 text-center mb-4">
            Are you sure you want to delete this attendance record?<br />
            This action cannot be undone.
          </p>

          {/* Record Details */}
          <div className="bg-[#E6F7F7] rounded-xl p-4 space-y-3 mb-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5 text-[#018790]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-neutral-900">
                  {attendance.employees?.first_name} {attendance.employees?.last_name}
                </p>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {attendance.employees?.employee_id || 'N/A'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center flex-shrink-0">
                <Calendar className="w-5 h-5 text-[#018790]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-neutral-900">
                  {new Date(attendance.date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
                <p className="text-xs text-neutral-500 capitalize mt-0.5">
                  Status: {attendance.status?.replace('_', ' ')}
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-6 py-2.5 text-sm font-medium text-neutral-700 bg-white border-2 border-neutral-200 rounded-lg hover:bg-neutral-50 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              className="flex-1 px-6 py-2.5 text-sm font-medium text-white bg-[#018790] rounded-lg hover:bg-[#016b73] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Deleting...
                </>
              ) : (
                'Yes, Delete'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

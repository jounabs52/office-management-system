'use client';

import { useState, useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';

export default function DeleteDesignationModal({ isOpen, onClose, onSuccess, onError, designation }) {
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
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/designations/${designation.id}`, {
        method: 'DELETE',
        priority: 'high', // High priority for faster execution
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete designation');
      }

      // Wait for successful database deletion before closing
      await onSuccess(); // Call success handler first to refresh data
      onClose(); // Only close modal after successful deletion from database
    } catch (err) {
      setError(err.message);
      setLoading(false); // Keep modal open on error
    }
  };

  if (!isOpen || !designation) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-white/30 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#018790] text-white px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-semibold">Confirm Deletion</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors"
            disabled={loading}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Warning Icon */}
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
          </div>

          {/* Warning Message */}
          <div className="text-center mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              This action cannot be undone
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to delete this designation?
            </p>

            {/* Designation Details */}
            <div className="bg-gray-50 rounded-lg p-4 text-left space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Designation Name:</span>
                <span className="text-sm font-bold text-gray-900">
                  {designation.name || '-'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Code:</span>
                <span className="text-sm font-medium text-gray-900">
                  {designation.code || '-'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Level:</span>
                <span className="text-sm font-medium text-gray-900">
                  {designation.level || '-'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Status:</span>
                <span className="text-sm font-medium text-gray-900">
                  {designation.status === 'active' ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="flex-1 px-6 py-2.5 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors disabled:opacity-50 font-medium"
              disabled={loading}
            >
              {loading ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

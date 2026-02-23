'use client';

import { useState } from 'react';
import { X, AlertTriangle, Loader2 } from 'lucide-react';

export default function DeleteHardwareModal({ hardware, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`/api/hardware/${hardware.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete hardware');
      }

      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 backdrop-blur-sm bg-white/30 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-lg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#018790] text-white px-6 py-4 flex items-center justify-between rounded-t-lg">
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
          <div className="flex justify-center mb-4">
            <div className="bg-red-100 rounded-full p-3">
              <AlertTriangle className="w-12 h-12 text-red-600" />
            </div>
          </div>

          {/* Warning Message */}
          <h3 className="text-xl font-bold text-center text-gray-900 mb-2">
            This action cannot be undone
          </h3>
          <p className="text-center text-gray-600 mb-6">
            Are you sure you want to delete this hardware record?
          </p>

          {/* Hardware Details */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Hardware ID:</span>
                <span className="text-sm font-semibold text-gray-900">HW-{hardware.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Name:</span>
                <span className="text-sm font-semibold text-gray-900">{hardware.hardware_name}</span>
              </div>
              {hardware.purchase_price && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Purchase Price:</span>
                  <span className="text-sm font-semibold text-gray-900">
                    Rs. {parseFloat(hardware.purchase_price).toLocaleString('en-PK')}
                  </span>
                </div>
              )}
              {hardware.sale_price && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Sale Price:</span>
                  <span className="text-sm font-semibold text-gray-900">
                    Rs. {parseFloat(hardware.sale_price).toLocaleString('en-PK')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={loading}
              className="flex-1 px-4 py-2 bg-[#018790]  text-white rounded-lg hover:bg-[#018790]  transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

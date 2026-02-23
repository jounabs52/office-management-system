'use client';

import { useState } from 'react';
import { X, AlertTriangle, Loader2 } from 'lucide-react';

export default function DeleteServiceModal({ service, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const formatCurrency = (amount) => {
    if (!amount || amount === 0) return '-';
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount).replace('PKR', 'Rs');
  };

  const handleDelete = async () => {
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`/api/services/${service.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete service');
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
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Delete Service
          </h2>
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
            <div className="bg-[#E6F7F7] rounded-full p-3">
              <AlertTriangle className="w-12 h-12 text-[#018790]" />
            </div>
          </div>

          {/* Warning Message */}
          <p className="text-center text-gray-600 mb-6">
            Are you sure you want to delete this service? If this service is used in sales orders, it will be marked as inactive instead of being permanently deleted.
          </p>

          {/* Service Details */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-6">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Service Name:</span>
                <span className="text-sm font-semibold text-gray-900">{service.service_name}</span>
              </div>
              {service.category && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Category:</span>
                  <span className="text-sm font-semibold text-gray-900">{service.category}</span>
                </div>
              )}
              {service.monthly_price > 0 && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Monthly Price:</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {formatCurrency(service.monthly_price)}
                  </span>
                </div>
              )}
              {service.yearly_price > 0 && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Yearly Price:</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {formatCurrency(service.yearly_price)}
                  </span>
                </div>
              )}
              {service.lifetime_price > 0 && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Lifetime Price:</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {formatCurrency(service.lifetime_price)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Status:</span>
                <span className={`text-sm font-semibold ${service.status === 'active' ? 'text-green-600' : 'text-gray-600'}`}>
                  {service.status === 'active' ? 'Active' : 'Inactive'}
                </span>
              </div>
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
              className="flex-1 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Deleting...' : 'Delete Service'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';

export default function DeleteCustomerModal({ isOpen, onClose, customer, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setLoading(false);
      setError('');
    }
  }, [isOpen]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const handleDelete = async () => {
    if (!customer) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/customers/${customer.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete customer');
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error('Error deleting customer:', err);
      setError(err.message || 'Failed to delete customer. Please try again.');
      setLoading(false);
    }
  };

  if (!isOpen || !customer) return null;

  const getCustomerTypeLabel = (type) => {
    const types = {
      regular: 'Regular',
      premium: 'Premium',
      vip: 'VIP'
    };
    return types[type] || 'Regular';
  };

  const getPaymentStatusLabel = (status) => {
    const statuses = {
      good_standing: 'Good Standing',
      payment_due: 'Payment Due',
      overdue: 'Overdue'
    };
    return statuses[status] || 'Good Standing';
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-md rounded-xl shadow-2xl overflow-hidden mx-4">
        {/* Header */}
        <div className="bg-[#018790] text-white px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="text-xl font-semibold">Delete Customer</h2>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="text-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>

            <p className="text-gray-700 mb-4">
              Are you sure you want to delete this customer? This action cannot be undone.
            </p>

            <div className="bg-gray-50 rounded-lg p-4 text-left mb-6">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Customer Name</span>
                  <span className="text-sm font-medium text-gray-900">{customer.name}</span>
                </div>
                {customer.email && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Email</span>
                    <span className="text-sm text-gray-700">{customer.email}</span>
                  </div>
                )}
                {customer.business_name && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Business</span>
                    <span className="text-sm text-gray-700">{customer.business_name}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Type</span>
                  <span className="text-sm text-gray-700">{getCustomerTypeLabel(customer.customer_type)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Status</span>
                  <span className={`text-sm font-medium ${
                    customer.payment_status === 'good_standing' ? 'text-green-600' :
                    customer.payment_status === 'overdue' ? 'text-red-600' : 'text-yellow-600'
                  }`}>
                    {getPaymentStatusLabel(customer.payment_status)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="px-6 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 font-medium"
              disabled={loading}
            >
              {loading ? 'Deleting...' : 'Delete Customer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import { X } from 'lucide-react';

export default function ViewCustomerModal({ isOpen, onClose, customer }) {
  if (!isOpen || !customer) return null;

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getCustomerTypeBadge = (type) => {
    const typeConfig = {
      regular: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Regular' },
      premium: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Premium' },
      vip: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'VIP' }
    };

    const config = typeConfig[type] || typeConfig.regular;
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  const getPaymentStatusBadge = (status) => {
    const statusConfig = {
      good_standing: { bg: 'bg-green-100', text: 'text-green-800', label: 'Good Standing' },
      payment_due: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Payment Due' },
      overdue: { bg: 'bg-red-100', text: 'text-red-800', label: 'Overdue' }
    };

    const config = statusConfig[status] || statusConfig.good_standing;
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 backdrop-blur-sm bg-white/30 flex items-end justify-end z-50"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl scrollbar-hide"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-[#018790] text-white px-6 py-4 flex justify-between items-center z-10">
          <h2 className="text-xl font-semibold">Customer Details</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Customer Type and Status Badges */}
          <div className="mb-6 flex items-center gap-3">
            {getCustomerTypeBadge(customer.customer_type)}
            {getPaymentStatusBadge(customer.payment_status)}
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="p-3 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
              <p className="text-xs text-gray-600 mb-1">Total Spend</p>
              <p className="text-sm font-bold text-gray-800">{formatCurrency(customer.total_spend)}</p>
            </div>
            <div className="p-3 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg">
              <p className="text-xs text-gray-600 mb-1">Transactions</p>
              <p className="text-sm font-bold text-gray-800">{customer.transaction_count || 0}</p>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Customer Name */}
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Customer Name
              </label>
              <p className="text-sm font-medium text-gray-900">
                {customer.name || '-'}
              </p>
            </div>

            {/* Email */}
            {customer.email && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Email
                </label>
                <p className="text-sm font-medium text-gray-900">
                  {customer.email}
                </p>
              </div>
            )}

            {/* Phone */}
            {customer.phone && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Phone
                </label>
                <p className="text-sm font-medium text-gray-900">
                  {customer.phone}
                </p>
              </div>
            )}

            {/* Business Name */}
            {customer.business_name && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Business Name
                </label>
                <p className="text-sm font-medium text-gray-900">
                  {customer.business_name}
                </p>
              </div>
            )}

            {/* Address */}
            {customer.address && (
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Address
                </label>
                <p className="text-sm font-medium text-gray-900">
                  {customer.address}
                </p>
              </div>
            )}

            {/* Customer Since */}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Customer Since
              </label>
              <p className="text-sm font-medium text-gray-900">
                {formatDate(customer.customer_since)}
              </p>
            </div>

            {/* First Payment Date */}
            {customer.first_payment_date && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  First Payment
                </label>
                <p className="text-sm font-medium text-gray-900">
                  {formatDate(customer.first_payment_date)}
                </p>
              </div>
            )}

            {/* Last Payment Date */}
            {customer.last_payment_date && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Last Payment
                </label>
                <p className="text-sm font-medium text-gray-900">
                  {formatDate(customer.last_payment_date)}
                </p>
              </div>
            )}
          </div>

          {/* Remarks */}
          {customer.remarks && (
            <div className="mt-6 pt-6 border-t">
              <label className="block text-xs font-medium text-gray-500 mb-2">
                Remarks
              </label>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {customer.remarks}
              </p>
            </div>
          )}

          {/* Additional Info */}
          <div className="mt-6 pt-6 border-t">
            <div className="grid grid-cols-2 gap-4 text-xs text-gray-500">
              <div>
                <span className="font-medium">Created:</span>{' '}
                {new Date(customer.created_at).toLocaleString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
              <div>
                <span className="font-medium">Updated:</span>{' '}
                {new Date(customer.updated_at).toLocaleString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
            </div>
          </div>

          {/* Close Button */}
          <div className="flex justify-end mt-6 pt-6 border-t">
            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

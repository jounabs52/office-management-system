'use client';

import { X, DollarSign, FileText, CheckCircle, XCircle, Calendar } from 'lucide-react';

export default function ViewHardwareModal({ hardware, onClose }) {
  // Format currency
  const formatCurrency = (amount) => {
    if (!amount) return 'Rs. 0';
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount).replace('PKR', 'Rs.');
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get status badge
  const getStatusBadge = (status) => {
    const styles = {
      active: { bg: 'bg-green-100', text: 'text-green-800', icon: <CheckCircle className="w-4 h-4" /> },
      inactive: { bg: 'bg-gray-100', text: 'text-gray-800', icon: <XCircle className="w-4 h-4" /> }
    };

    const style = styles[status] || styles.active;

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-sm font-semibold rounded-full ${style.bg} ${style.text}`}>
        {style.icon}
        {status === 'active' ? 'Active' : 'Inactive'}
      </span>
    );
  };

  // Calculate profit margin
  const profitMargin = hardware.sale_price && hardware.purchase_price
    ? ((hardware.sale_price - hardware.purchase_price) / hardware.purchase_price * 100).toFixed(2)
    : 0;

  const profitAmount = hardware.sale_price && hardware.purchase_price
    ? hardware.sale_price - hardware.purchase_price
    : 0;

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
          {/* Header - Fixed */}
          <div className="sticky top-0 bg-[#018790] text-white px-6 py-4 flex justify-between items-center z-10 flex-shrink-0">
            <h2 className="text-xl font-semibold">Hardware Details</h2>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content - Scrollable */}
          <div className="flex-1 overflow-y-auto scrollbar-hide p-6" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            {/* Header Card */}
            <div className="bg-gradient-to-r from-[#018790] to-[#016970] rounded-lg p-6 text-white mb-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-2xl font-bold mb-2">{hardware.hardware_name}</h3>
                  <p className="text-white/80 text-sm">Hardware ID: HW-{hardware.id}</p>
                </div>
                <div>
                  {getStatusBadge(hardware.status)}
                </div>
              </div>
            </div>

            {/* Price Information */}
            <div className="mb-6">
              <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-[#018790]" />
                Price Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-600 mb-1">Purchase Price</p>
                  <p className="text-xl font-bold text-blue-900">{formatCurrency(hardware.purchase_price)}</p>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-600 mb-1">Sale Price</p>
                  <p className="text-xl font-bold text-green-900">{formatCurrency(hardware.sale_price)}</p>
                </div>

                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <p className="text-sm text-purple-600 mb-1">Profit Margin</p>
                  <p className="text-xl font-bold text-purple-900">{profitMargin}%</p>
                  <p className="text-xs text-purple-600 mt-1">{formatCurrency(profitAmount)}</p>
                </div>
              </div>
            </div>

            {/* Additional Information */}
            {hardware.remark && (
              <div className="mb-6">
                <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#018790]" />
                  Remark
                </h4>
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <p className="text-gray-700 whitespace-pre-wrap">{hardware.remark}</p>
                </div>
              </div>
            )}

            {/* System Information */}
            <div className="mb-6">
              <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#018790]" />
                System Information
              </h4>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Created At</p>
                    <p className="text-sm font-medium text-gray-900">{formatDate(hardware.created_at)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Last Updated</p>
                    <p className="text-sm font-medium text-gray-900">{formatDate(hardware.updated_at)}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Close Button - Fixed at bottom */}
          <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex justify-end flex-shrink-0">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

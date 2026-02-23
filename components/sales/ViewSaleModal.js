'use client';

import { X } from 'lucide-react';

export default function ViewSaleModal({ isOpen, onClose, sale }) {
  if (!isOpen || !sale) return null;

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
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      paid: { bg: 'bg-green-100', text: 'text-green-800' },
      partial: { bg: 'bg-blue-100', text: 'text-blue-800' },
      cancelled: { bg: 'bg-red-100', text: 'text-red-800' }
    };
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text} capitalize`}>
        {status}
      </span>
    );
  };

  const getSubscriptionBadge = (type) => {
    const typeConfig = {
      monthly: { bg: 'bg-purple-100', text: 'text-purple-800' },
      yearly: { bg: 'bg-indigo-100', text: 'text-indigo-800' },
      lifetime: { bg: 'bg-teal-100', text: 'text-teal-800' }
    };
    const config = typeConfig[type] || typeConfig.monthly;
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text} capitalize`}>
        {type}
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
          <h2 className="text-xl font-semibold">Sale Order Details</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Sale ID and Status */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Sale ID</p>
              <p className="text-lg font-bold text-[#018790]">{sale.sale_id}</p>
            </div>
            <div className="flex items-center gap-2">
              {getSubscriptionBadge(sale.subscription_type)}
              {getStatusBadge(sale.payment_status)}
            </div>
          </div>

          {/* Customer Info */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Customer Information</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500">Name</p>
                <p className="text-sm font-medium text-gray-900">{sale.customer?.name || '-'}</p>
              </div>
              {sale.customer?.business_name && (
                <div>
                  <p className="text-xs text-gray-500">Business</p>
                  <p className="text-sm font-medium text-gray-900">{sale.customer.business_name}</p>
                </div>
              )}
              {sale.customer?.email && (
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-sm text-gray-900">{sale.customer.email}</p>
                </div>
              )}
              {sale.customer?.phone && (
                <div>
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="text-sm text-gray-900">{sale.customer.phone}</p>
                </div>
              )}
            </div>
          </div>

          {/* Products */}
          {sale.sale_items && sale.sale_items.filter(item => item.product_id).length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Products ({sale.sale_items.filter(item => item.product_id).length})</h3>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-600">Product</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-600">Qty</th>
                      <th className="px-3 py-2 text-right text-xs font-medium text-gray-600">Price</th>
                      <th className="px-3 py-2 text-right text-xs font-medium text-gray-600">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sale.sale_items.filter(item => item.product_id).map((item, index) => (
                      <tr key={index}>
                        <td className="px-3 py-2 text-sm text-gray-900">{item.product_name}</td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-center">{item.quantity}</td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-right">{formatCurrency(item.unit_price)}</td>
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 text-right">{formatCurrency(item.total_price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Hardware */}
          {sale.sale_items && sale.sale_items.filter(item => item.hardware_id).length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Hardware ({sale.sale_items.filter(item => item.hardware_id).length})</h3>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-600">Hardware</th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-600">Qty</th>
                      <th className="px-3 py-2 text-right text-xs font-medium text-gray-600">Price</th>
                      <th className="px-3 py-2 text-right text-xs font-medium text-gray-600">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sale.sale_items.filter(item => item.hardware_id).map((item, index) => (
                      <tr key={index}>
                        <td className="px-3 py-2 text-sm text-gray-900">{item.hardware_name}</td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-center">{item.quantity}</td>
                        <td className="px-3 py-2 text-sm text-gray-600 text-right">{formatCurrency(item.unit_price)}</td>
                        <td className="px-3 py-2 text-sm font-medium text-gray-900 text-right">{formatCurrency(item.total_price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Pricing Summary */}
          <div className="mb-6 p-4 bg-gradient-to-br from-[#E6F7F7] to-white rounded-lg">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Pricing Summary</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal:</span>
                <span className="font-medium">{formatCurrency(sale.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Discount:</span>
                <span className="font-medium text-red-600">-{formatCurrency(sale.discount)}</span>
              </div>
              <div className="flex justify-between text-lg pt-2 border-t border-gray-200">
                <span className="font-semibold">Total Amount:</span>
                <span className="font-bold text-[#018790]">{formatCurrency(sale.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {sale.notes && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Notes</h3>
              <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{sale.notes}</p>
            </div>
          )}

          {/* Dates */}
          <div className="pt-4 border-t">
            <div className="grid grid-cols-2 gap-4 text-xs text-gray-500">
              <div>
                <span className="font-medium">Created:</span><br />
                {formatDate(sale.created_at)}
              </div>
              <div>
                <span className="font-medium">Updated:</span><br />
                {formatDate(sale.updated_at)}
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

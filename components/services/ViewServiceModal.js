'use client';

import { X, DollarSign, CheckCircle, XCircle, Calendar, Tag, List } from 'lucide-react';

export default function ViewServiceModal({ service, onClose }) {
  // Format currency
  const formatCurrency = (amount) => {
    if (!amount || amount === 0) return '-';
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount).replace('PKR', 'Rs');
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
            <h2 className="text-xl font-semibold">Service Details</h2>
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
                  <h3 className="text-2xl font-bold mb-2">{service.service_name}</h3>
                  <p className="text-white/80 text-sm">Service ID: SRV-{service.id}</p>
                  {service.category && (
                    <div className="mt-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-white/20 rounded-full">
                        <Tag className="w-3 h-3" />
                        {service.category}
                      </span>
                    </div>
                  )}
                </div>
                <div>
                  {getStatusBadge(service.status)}
                </div>
              </div>
            </div>

            {/* Price Information */}
            <div className="mb-6">
              <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-[#018790]" />
                Pricing Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <p className="text-sm text-blue-600 mb-1">Monthly Price</p>
                  <p className="text-xl font-bold text-blue-900">{formatCurrency(service.monthly_price)}</p>
                </div>

                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                  <p className="text-sm text-indigo-600 mb-1">Semi-annually Price</p>
                  <p className="text-xl font-bold text-indigo-900">{formatCurrency(service.semiannually_price)}</p>
                </div>

                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-sm text-green-600 mb-1">Yearly Price</p>
                  <p className="text-xl font-bold text-green-900">{formatCurrency(service.yearly_price)}</p>
                </div>

                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <p className="text-sm text-orange-600 mb-1">2 Years Price</p>
                  <p className="text-xl font-bold text-orange-900">{formatCurrency(service.two_years_price)}</p>
                </div>

                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                  <p className="text-sm text-purple-600 mb-1">Lifetime Price</p>
                  <p className="text-xl font-bold text-purple-900">{formatCurrency(service.lifetime_price)}</p>
                </div>

                {(service.custom_duration || service.custom_price > 0) && (
                  <div className="bg-pink-50 border border-pink-200 rounded-lg p-4">
                    <p className="text-sm text-pink-600 mb-1">
                      {service.custom_duration || 'Custom'} Price
                    </p>
                    <p className="text-xl font-bold text-pink-900">{formatCurrency(service.custom_price)}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Features */}
            {service.features && service.features.length > 0 && (
              <div className="mb-6">
                <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <List className="w-5 h-5 text-[#018790]" />
                  Features
                </h4>
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <ul className="space-y-2">
                    {service.features.map((feature, index) => (
                      <li key={index} className="flex items-start gap-2 text-gray-700">
                        <CheckCircle className="w-4 h-4 text-[#018790] mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{feature}</span>
                      </li>
                    ))}
                  </ul>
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
                    <p className="text-sm font-medium text-gray-900">{formatDate(service.created_at)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Last Updated</p>
                    <p className="text-sm font-medium text-gray-900">{formatDate(service.updated_at)}</p>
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

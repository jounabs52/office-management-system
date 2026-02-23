'use client';

import { X, DollarSign, Tag, Check } from 'lucide-react';

export default function ViewProjectModal({ isOpen, onClose, product }) {
  if (!isOpen || !product) return null;

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Get category badge color
  const getCategoryBadge = (category) => {
    const categoryConfig = {
      'SaaS': { bg: 'bg-blue-100', text: 'text-blue-800' },
      'Mobile App': { bg: 'bg-purple-100', text: 'text-purple-800' },
      'AI Tool': { bg: 'bg-orange-100', text: 'text-orange-800' },
      'Custom Software': { bg: 'bg-indigo-100', text: 'text-indigo-800' }
    };

    const config = categoryConfig[category] || { bg: 'bg-gray-100', text: 'text-gray-800' };
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${config.bg} ${config.text}`}>
        {category || 'Uncategorized'}
      </span>
    );
  };

  const features = product.features || [];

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
            <h2 className="text-xl font-semibold">Product Details</h2>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content - Scrollable */}
          <div className="flex-1 overflow-y-auto p-6 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <div className="space-y-6">
            {/* Product Name & Status */}
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{product.name}</h3>
                {product.category && (
                  <div className="mt-2">
                    {getCategoryBadge(product.category)}
                  </div>
                )}
              </div>
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium ${
                  product.is_active
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {product.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>

            {/* Pricing */}
            <div className="bg-[#E6F7F7] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <DollarSign className="w-5 h-5 text-[#018790]" />
                <h4 className="font-semibold text-gray-900">Pricing Details</h4>
              </div>
              <div className="space-y-2">
                {product.monthly_price > 0 && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Monthly Price</span>
                    <span className="text-sm font-medium text-gray-900">{formatCurrency(product.monthly_price)}</span>
                  </div>
                )}
                {product.yearly_price > 0 && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Yearly Price</span>
                    <span className="text-sm font-medium text-gray-900">{formatCurrency(product.yearly_price)}</span>
                  </div>
                )}
                {product.lifetime_price > 0 && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Lifetime Price</span>
                    <span className="text-sm font-medium text-[#018790] font-bold">{formatCurrency(product.lifetime_price)}</span>
                  </div>
                )}
                {!product.monthly_price && !product.yearly_price && !product.lifetime_price && (
                  <p className="text-sm text-gray-500">No pricing information available</p>
                )}
              </div>
            </div>

            {/* Features */}
            {features.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Check className="w-5 h-5 text-[#018790]" />
                  <h4 className="font-semibold text-gray-900">Features ({features.length})</h4>
                </div>
                <div className="space-y-2">
                  {features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#018790]" />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            {product.description && (
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Tag className="w-5 h-5 text-[#018790]" />
                  <h4 className="font-semibold text-gray-900">Description</h4>
                </div>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{product.description}</p>
              </div>
            )}

            {/* Timestamps */}
            <div className="text-xs text-gray-400 pt-4 border-t border-gray-100">
              <p>Created: {formatDate(product.created_at)}</p>
              <p>Last Updated: {formatDate(product.updated_at)}</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white px-6 py-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="w-full px-6 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
      </div>
    </>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';

export default function DeleteProjectModal({ isOpen, onClose, onSuccess, product }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [softDeleteMessage, setSoftDeleteMessage] = useState('');

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setLoading(false);
      setError('');
      setSoftDeleteMessage('');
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
    if (!product) return;

    setLoading(true);
    setError('');
    setSoftDeleteMessage('');

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'DELETE',
        priority: 'high',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete product');
      }

      // Check if it was a soft delete
      if (data.soft_delete) {
        setSoftDeleteMessage(data.message || 'Product marked as inactive because it is used in sales orders.');
      }

      // Wait for successful database deletion before closing
      await onSuccess();
      onClose();
    } catch (err) {
      console.error('Error deleting product:', err);
      setError(err.message || 'Failed to delete product. Please try again.');
      setLoading(false);
    }
  };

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

  return (
    <div
      className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-xl shadow-2xl overflow-hidden mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#018790] text-white px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="text-xl font-semibold">Delete Product</h2>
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

          {softDeleteMessage && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 text-yellow-700 rounded-lg text-sm">
              {softDeleteMessage}
            </div>
          )}

          <div className="text-center">
            <div className="w-16 h-16 bg-[#E6F7F7] rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-[#018790]" />
            </div>

            <p className="text-gray-700 mb-4">
              Are you sure you want to delete this product? If this product is used in sales orders, it will be marked as inactive instead of being permanently deleted.
            </p>

            <div className="bg-gray-50 rounded-lg p-4 text-left mb-6">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Product Name</span>
                  <span className="text-sm font-medium text-gray-900">{product.name}</span>
                </div>
                {product.category && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Category</span>
                    <span className="text-sm text-gray-700">{product.category}</span>
                  </div>
                )}
                {product.lifetime_price > 0 && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Lifetime Price</span>
                    <span className="text-sm font-medium text-gray-900">{formatCurrency(product.lifetime_price)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Status</span>
                  <span className={`text-sm font-medium ${product.is_active ? 'text-green-600' : 'text-red-600'}`}>
                    {product.is_active ? 'Active' : 'Inactive'}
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
              className="px-6 py-2.5 bg-[#018790] text-white rounded-lg hover:bg-[#018790] transition-colors disabled:opacity-50 font-medium"
              disabled={loading}
            >
              {loading ? 'Deleting...' : 'Delete Product'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

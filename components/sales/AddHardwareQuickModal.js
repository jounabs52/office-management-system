'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

export default function AddHardwareQuickModal({ isOpen, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    hardware_name: '',
    purchase_price: '',
    sale_price: '',
    remark: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.hardware_name.trim()) {
      setError('Hardware name is required');
      return;
    }

    if (!formData.purchase_price || parseFloat(formData.purchase_price) < 0) {
      setError('Valid purchase price is required');
      return;
    }

    if (!formData.sale_price || parseFloat(formData.sale_price) < 0) {
      setError('Valid sale price is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/hardware', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          hardware_name: formData.hardware_name.trim(),
          purchase_price: parseFloat(formData.purchase_price),
          sale_price: parseFloat(formData.sale_price),
          remark: formData.remark.trim() || null,
          status: 'active'
        }),
        priority: 'high'
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to add hardware');
      }

      // Reset form
      setFormData({
        hardware_name: '',
        purchase_price: '',
        sale_price: '',
        remark: ''
      });

      onSuccess(data.hardware);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-[60] p-4">
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#018790] text-white px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <h2 className="text-lg font-bold">Add New Hardware</h2>
          <button
            onClick={onClose}
            disabled={loading}
            className="p-1.5 hover:bg-white/20 rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="space-y-4">
            {/* Hardware Name */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Hardware Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="hardware_name"
                value={formData.hardware_name}
                onChange={handleChange}
                placeholder="Enter hardware name"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                disabled={loading}
                autoFocus
              />
            </div>

            {/* Pricing */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  Purchase Price (PKR) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="purchase_price"
                  value={formData.purchase_price}
                  onChange={handleChange}
                  placeholder="0"
                  step="0.01"
                  min="0"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  disabled={loading}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  Sale Price (PKR) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="sale_price"
                  value={formData.sale_price}
                  onChange={handleChange}
                  placeholder="0"
                  step="0.01"
                  min="0"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Remark */}
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Remark
              </label>
              <textarea
                name="remark"
                value={formData.remark}
                onChange={handleChange}
                placeholder="Optional notes or remarks..."
                rows="2"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                disabled={loading}
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2 border border-neutral-300 text-neutral-700 rounded-lg hover:bg-neutral-50 font-medium transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium transition-colors disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add Hardware'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

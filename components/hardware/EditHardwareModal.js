'use client';

import { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import SearchableSelect from '@/components/ui/SearchableSelect';

export default function EditHardwareModal({ hardware, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    hardware_name: '',
    purchase_price: '',
    sale_price: '',
    remark: '',
    status: 'Active'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Status options
  const statusOptions = ['Active', 'Inactive'];

  useEffect(() => {
    if (hardware) {
      setFormData({
        hardware_name: hardware.hardware_name || '',
        purchase_price: hardware.purchase_price || '',
        sale_price: hardware.sale_price || '',
        remark: hardware.remark || '',
        status: hardware.status === 'active' ? 'Active' : 'Inactive'
      });
    }
  }, [hardware]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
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

    try {
      const response = await fetch(`/api/hardware/${hardware.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          purchase_price: parseFloat(formData.purchase_price),
          sale_price: parseFloat(formData.sale_price),
          status: formData.status.toLowerCase()
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update hardware');
      }

      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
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
            <h2 className="text-xl font-semibold">Edit Hardware</h2>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form - Scrollable */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <div className="p-6">
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                {/* Hardware ID (read-only) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Hardware ID
                  </label>
                  <input
                    type="text"
                    value={`HW-${hardware.id}`}
                    readOnly
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                  />
                </div>

                {/* Hardware Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Hardware Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="hardware_name"
                    value={formData.hardware_name}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Enter hardware name"
                    required
                  />
                </div>

                {/* Purchase and Sale Price */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Purchase Price <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      name="purchase_price"
                      value={formData.purchase_price}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Sale Price <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      name="sale_price"
                      value={formData.sale_price}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      required
                    />
                  </div>
                </div>

                {/* Remark */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Remark
                  </label>
                  <textarea
                    name="remark"
                    value={formData.remark}
                    onChange={handleChange}
                    rows="4"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Enter any additional notes..."
                  />
                </div>

                {/* Status */}
                <div>
                  <SearchableSelect
                    label="Status"
                    value={formData.status}
                    onChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                    options={statusOptions}
                    placeholder="Select status"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Buttons - Fixed at bottom */}
            <div className="sticky bottom-0 bg-white border-t border-gray-200 px-6 py-4 flex justify-end gap-3 flex-shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {loading ? 'Updating...' : 'Update Hardware'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

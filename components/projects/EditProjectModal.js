'use client';

import { useState, useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

export default function EditProjectModal({ isOpen, onClose, onSuccess, product }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    monthly_price: '',
    yearly_price: '',
    lifetime_price: '',
    features: [],
    is_active: true
  });
  const [newFeature, setNewFeature] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const categoryOptions = [
    { value: 'SaaS', label: 'SaaS' },
    { value: 'Mobile App', label: 'Mobile App' },
    { value: 'AI Tool', label: 'AI Tool' },
    { value: 'Custom Software', label: 'Custom Software' }
  ];

  const statusOptions = [
    { value: 'true', label: 'Active' },
    { value: 'false', label: 'Inactive' }
  ];

  // Load product data when modal opens
  useEffect(() => {
    if (product && isOpen) {
      setFormData({
        name: product.name || '',
        description: product.description || '',
        category: product.category || '',
        monthly_price: product.monthly_price?.toString() || '',
        yearly_price: product.yearly_price?.toString() || '',
        lifetime_price: product.lifetime_price?.toString() || '',
        features: product.features || [],
        is_active: product.is_active !== false
      });
      setError('');
      setNewFeature('');
    }
  }, [product, isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleStatusChange = (e) => {
    setFormData(prev => ({
      ...prev,
      is_active: e.target.value === 'true'
    }));
  };

  const handleAddFeature = () => {
    if (newFeature.trim()) {
      setFormData(prev => ({
        ...prev,
        features: [...prev.features, newFeature.trim()]
      }));
      setNewFeature('');
    }
  };

  const handleRemoveFeature = (index) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddFeature();
    }
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      setError('Product name is required');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description || null,
          category: formData.category || null,
          monthly_price: parseFloat(formData.monthly_price) || 0,
          yearly_price: parseFloat(formData.yearly_price) || 0,
          lifetime_price: parseFloat(formData.lifetime_price) || 0,
          features: formData.features,
          is_active: formData.is_active
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update product');
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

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
            <h2 className="text-xl font-semibold">Edit Product</h2>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Product Name */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  placeholder="Enter product name"
                  required
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Category
                </label>
                <SearchableSelect
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  options={categoryOptions}
                  placeholder="Select category"
                />
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <SearchableSelect
                  name="is_active"
                  value={formData.is_active.toString()}
                  onChange={handleStatusChange}
                  options={statusOptions}
                  placeholder="Select status"
                />
              </div>

              {/* Pricing Section Header */}
              <div className="md:col-span-2">
                <h3 className="text-md font-semibold text-gray-900 border-b border-gray-200 pb-2 mb-2">
                  Pricing Details
                </h3>
              </div>

              {/* Monthly Price */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Monthly Price (PKR)
                </label>
                <input
                  type="number"
                  name="monthly_price"
                  value={formData.monthly_price}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  placeholder="0.00"
                />
              </div>

              {/* Yearly Price */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Yearly Price (PKR)
                </label>
                <input
                  type="number"
                  name="yearly_price"
                  value={formData.yearly_price}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  placeholder="0.00"
                />
              </div>

              {/* Lifetime Price */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Lifetime Price (PKR)
                </label>
                <input
                  type="number"
                  name="lifetime_price"
                  value={formData.lifetime_price}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  placeholder="0.00"
                />
              </div>

              {/* Features Section */}
              <div className="md:col-span-2">
                <h3 className="text-md font-semibold text-gray-900 border-b border-gray-200 pb-2 mb-2">
                  Features
                </h3>
              </div>

              {/* Add Feature Input */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Add Features
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newFeature}
                    onChange={(e) => setNewFeature(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Enter a feature and press Enter or click Add"
                  />
                </div>
              </div>

              {/* Features List */}
              {formData.features.length > 0 && (
                <div className="md:col-span-2">
                  <div className="border border-gray-200 rounded-lg p-3 space-y-2 max-h-40 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    {formData.features.map((feature, index) => (
                      <div key={index} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
                        <span className="text-sm text-gray-700">{feature}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFeature(index)}
                          className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="3"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                  placeholder="Enter product description..."
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 mt-6 pt-6 border-t">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors disabled:opacity-50 font-medium"
                disabled={loading}
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
      </div>
    </>
  );
}

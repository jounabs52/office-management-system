'use client';

import { useState, useEffect } from 'react';
import { X, Loader2, Trash2 } from 'lucide-react';
import SearchableSelect from '@/components/ui/SearchableSelect';

export default function EditServiceModal({ service, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    service_name: '',
    category: '',
    monthly_price: '',
    semiannually_price: '',
    yearly_price: '',
    two_years_price: '',
    lifetime_price: '',
    custom_price: '',
    custom_duration: '',
    status: 'Active'
  });

  const [features, setFeatures] = useState([]);
  const [currentFeature, setCurrentFeature] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Status options
  const statusOptions = ['Active', 'Inactive'];

  useEffect(() => {
    if (service) {
      setFormData({
        service_name: service.service_name || '',
        category: service.category || '',
        monthly_price: service.monthly_price || '',
        semiannually_price: service.semiannually_price || '',
        yearly_price: service.yearly_price || '',
        two_years_price: service.two_years_price || '',
        lifetime_price: service.lifetime_price || '',
        custom_price: service.custom_price || '',
        custom_duration: service.custom_duration || '',
        status: service.status === 'active' ? 'Active' : 'Inactive'
      });
      setFeatures(service.features || []);
    }
  }, [service]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleAddFeature = () => {
    if (currentFeature.trim()) {
      setFeatures(prev => [...prev, currentFeature.trim()]);
      setCurrentFeature('');
    }
  };

  const handleRemoveFeature = (index) => {
    setFeatures(prev => prev.filter((_, i) => i !== index));
  };

  const handleFeatureKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddFeature();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.service_name.trim()) {
      setError('Service name is required');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/services/${service.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          service_name: formData.service_name,
          category: formData.category,
          features: features,
          monthly_price: parseFloat(formData.monthly_price) || 0,
          semiannually_price: parseFloat(formData.semiannually_price) || 0,
          yearly_price: parseFloat(formData.yearly_price) || 0,
          two_years_price: parseFloat(formData.two_years_price) || 0,
          lifetime_price: parseFloat(formData.lifetime_price) || 0,
          custom_price: parseFloat(formData.custom_price) || 0,
          custom_duration: formData.custom_duration,
          status: formData.status.toLowerCase()
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update service');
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
            <h2 className="text-xl font-semibold">Edit Service</h2>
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
                {/* Service ID (read-only) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Service ID
                  </label>
                  <input
                    type="text"
                    value={`SRV-${service.id}`}
                    readOnly
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                  />
                </div>

                {/* Service Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Service Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="service_name"
                    value={formData.service_name}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Enter service name"
                    required
                  />
                </div>

                {/* Category and Status */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Category
                    </label>
                    <input
                      type="text"
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="Enter category"
                    />
                  </div>

                  <SearchableSelect
                    label="Status"
                    value={formData.status}
                    onChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                    options={statusOptions}
                    placeholder="Select status"
                    required
                  />
                </div>

                {/* Pricing Details - All Options */}
                <div className="border-t pt-4">
                  <h3 className="text-md font-semibold text-gray-900 mb-3">Pricing Details</h3>

                  <div className="space-y-4">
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                      />
                    </div>

                    {/* Semi-annually Price */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Semi-annually Price (PKR)
                      </label>
                      <input
                        type="number"
                        name="semiannually_price"
                        value={formData.semiannually_price}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                        placeholder="0.00"
                        step="0.01"
                        min="0"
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                      />
                    </div>

                    {/* 2 Years Price */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        2 Years Price (PKR)
                      </label>
                      <input
                        type="number"
                        name="two_years_price"
                        value={formData.two_years_price}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                      />
                    </div>

                    {/* Lifetime Price */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Lifetime Price (PKR)
                      </label>
                      <input
                        type="number"
                        name="lifetime_price"
                        value={formData.lifetime_price}
                        onChange={handleChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                      />
                    </div>

                    {/* Custom Duration and Price */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Custom Duration
                        </label>
                        <input
                          type="text"
                          name="custom_duration"
                          value={formData.custom_duration}
                          onChange={handleChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                          placeholder="e.g., 3 Months, 6 Months"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Custom Price (PKR)
                        </label>
                        <input
                          type="number"
                          name="custom_price"
                          value={formData.custom_price}
                          onChange={handleChange}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                          placeholder="0.00"
                          step="0.01"
                          min="0"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Features */}
                <div className="border-t pt-4">
                  <h3 className="text-md font-semibold text-gray-900 mb-3">Features</h3>
                  <div className="mb-3">
                    <input
                      type="text"
                      value={currentFeature}
                      onChange={(e) => setCurrentFeature(e.target.value)}
                      onKeyDown={handleFeatureKeyDown}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent text-sm"
                      placeholder="Enter a feature and press Enter"
                    />
                  </div>

                  {features.length > 0 && (
                    <div className="space-y-2">
                      {features.map((feature, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg">
                          <span className="text-sm text-gray-700">{feature}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFeature(index)}
                            className="text-red-600 hover:text-red-800 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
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
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

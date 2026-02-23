'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export default function AddItemModal({ isOpen, onClose, onSuccess, type = 'department' }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    // Customer-specific fields
    email: '',
    phone: '',
    address: '',
    // Hardware-specific fields
    category: '',
    cost_price: '',
    selling_price: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Get title and field labels based on type
  const getConfig = () => {
    switch (type) {
      case 'department':
        return { title: 'Add Department', fieldLabel: 'Department Name' };
      case 'designation':
        return { title: 'Add Designation', fieldLabel: 'Designation Name' };
      case 'customer':
        return { title: 'Add Customer', fieldLabel: 'Customer Name' };
      case 'hardware':
        return { title: 'Add Hardware Product', fieldLabel: 'Hardware Name' };
      default:
        return { title: 'Add Item', fieldLabel: 'Name' };
    }
  };

  const { title, fieldLabel } = getConfig();

  useEffect(() => {
    if (isOpen) {
      setFormData({
        name: '',
        description: '',
        email: '',
        phone: '',
        address: '',
        category: '',
        cost_price: '',
        selling_price: ''
      });
      setError('');
    }
  }, [isOpen]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setError(`${fieldLabel} is required`);
      return;
    }

    // Additional validation for hardware
    if (type === 'hardware' && !formData.selling_price) {
      setError('Selling price is required for hardware');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let endpoint, body;

      switch (type) {
        case 'department':
          endpoint = '/api/departments';
          body = {
            name: formData.name.trim(),
            description: formData.description.trim() || null
          };
          break;
        case 'designation':
          endpoint = '/api/designations';
          body = {
            name: formData.name.trim(),
            description: formData.description.trim() || null
          };
          break;
        case 'customer':
          endpoint = '/api/customers';
          body = {
            name: formData.name.trim(),
            email: formData.email.trim() || null,
            phone: formData.phone.trim() || null,
            address: formData.address.trim() || null
          };
          break;
        case 'hardware':
          endpoint = '/api/hardware-products';
          body = {
            name: formData.name.trim(),
            category: formData.category.trim() || 'General',
            description: formData.description.trim() || null,
            cost_price: parseFloat(formData.cost_price) || 0,
            selling_price: parseFloat(formData.selling_price) || 0,
            stock_quantity: 0,
            is_active: true
          };
          break;
        default:
          throw new Error('Invalid type');
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `Failed to add ${type}`);
      }

      // Extract the actual object from response based on type
      let newItem;
      switch (type) {
        case 'department':
          newItem = data.department;
          break;
        case 'designation':
          newItem = data.designation;
          break;
        case 'customer':
          newItem = data.customer;
          break;
        case 'hardware':
          newItem = data.product;
          break;
        default:
          newItem = data;
      }

      onSuccess(newItem);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-[100]"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-lg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#018790] text-white px-6 py-4 flex justify-between items-center rounded-t-lg">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {/* Name Field - Required for all types */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {fieldLabel} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                placeholder={`Enter ${type === 'hardware' ? 'hardware' : type} name`}
                autoFocus
              />
            </div>

            {/* Customer-specific fields */}
            {type === 'customer' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email <span className="text-gray-400">(Optional)</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Enter email"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone <span className="text-gray-400">(Optional)</span>
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Enter phone number"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address <span className="text-gray-400">(Optional)</span>
                  </label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                    placeholder="Enter address"
                  />
                </div>
              </>
            )}

            {/* Hardware-specific fields */}
            {type === 'hardware' && (
              <>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cost Price (PKR)
                    </label>
                    <input
                      type="number"
                      name="cost_price"
                      value={formData.cost_price}
                      onChange={handleChange}
                      min="0"
                      step="1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Selling Price (PKR) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      name="selling_price"
                      value={formData.selling_price}
                      onChange={handleChange}
                      min="0"
                      step="1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="0"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Description Field - For department/designation/hardware */}
            {(type === 'department' || type === 'designation' || type === 'hardware') && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description <span className="text-gray-400">(Optional)</span>
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                  placeholder="Enter description"
                />
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-[#018790] rounded-lg hover:bg-[#017a82] transition-colors disabled:opacity-50"
            >
              {loading ? 'Adding...' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

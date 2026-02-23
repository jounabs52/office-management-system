'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import SearchableSelect from '../SearchableSelect';
import AddCategoryModal from './AddCategoryModal';

export default function AddExpenseModal({
  isOpen,
  onClose,
  onSuccess,
  onCategoryAdded,
  editExpense = null,
  categories = [],
  employees = []
}) {
  const [formData, setFormData] = useState({
    title: '',
    category_id: '',
    amount: '',
    expense_date: new Date().toISOString().split('T')[0],
    employee_id: '',
    description: '',
    remarks: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editExpense) {
        setFormData({
          title: editExpense.title || '',
          category_id: editExpense.category_id || '',
          amount: editExpense.amount || '',
          expense_date: editExpense.expense_date || new Date().toISOString().split('T')[0],
          employee_id: editExpense.employee_id || '',
          description: editExpense.description || '',
          remarks: editExpense.remarks || ''
        });
      } else {
        setFormData({
          title: '',
          category_id: '',
          amount: '',
          expense_date: new Date().toISOString().split('T')[0],
          employee_id: '',
          description: '',
          remarks: ''
        });
      }
      setError('');
      setLoading(false); // Reset loading state when modal opens
    }
  }, [isOpen, editExpense]);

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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleCategoryChange = (e) => {
    setFormData(prev => ({ ...prev, category_id: e.target.value }));
    setError('');
  };

  const handleAddCategoryClick = () => {
    setShowAddCategoryModal(true);
  };

  const handleCategorySuccess = (newCategory) => {
    setFormData(prev => ({ ...prev, category_id: newCategory.id }));
    onCategoryAdded();
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      setError('Title is required');
      return false;
    }

    if (!formData.category_id) {
      setError('Category is required');
      return false;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      setError('Valid amount is required');
      return false;
    }

    if (!formData.expense_date) {
      setError('Expense date is required');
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
      const url = editExpense ? `/api/expenses/${editExpense.id}` : '/api/expenses';
      const method = editExpense ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
        priority: 'high'
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save expense');
      }

      // Reset loading state before closing
      setLoading(false);
      // Close modal
      onClose();
      // Trigger refresh in background
      onSuccess();
    } catch (err) {
      setError(err.message);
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
            <h2 className="text-xl font-semibold">
              {editExpense ? 'Edit Expense' : 'Add New Expense'}
            </h2>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
              disabled={loading}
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
                {/* Title */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expense Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Enter expense title"
                    required
                  />
                </div>

                {/* Category */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    name="category_id"
                    value={formData.category_id}
                    onChange={handleCategoryChange}
                    options={categories.map(cat => ({
                      value: cat.id,
                      label: cat.name
                    }))}
                    placeholder="Select category"
                    showAddButton={true}
                    addButtonLabel="Add Category"
                    onAddClick={handleAddCategoryClick}
                  />
                </div>

                {/* Amount */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Amount (PKR) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleChange}
                    step="0.01"
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="0.00"
                    required
                  />
                </div>

                {/* Expense Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expense Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="expense_date"
                    value={formData.expense_date}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    required
                  />
                </div>

                {/* Employee */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Employee (Optional)
                  </label>
                  <SearchableSelect
                    name="employee_id"
                    value={formData.employee_id}
                    onChange={handleChange}
                    options={[
                      { value: '', label: 'None' },
                      ...employees.map(emp => ({
                        value: emp.id,
                        label: `${emp.first_name} ${emp.last_name}`
                      }))
                    ]}
                    placeholder="Select employee"
                  />
                </div>

                {/* Description */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                    placeholder="Enter expense description..."
                  />
                </div>

                {/* Remarks */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Remarks
                  </label>
                  <textarea
                    name="remarks"
                    value={formData.remarks}
                    onChange={handleChange}
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                    placeholder="Enter any additional remarks..."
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
                  {loading ? 'Saving...' : editExpense ? 'Update Expense' : 'Add Expense'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Add Category Modal */}
      <AddCategoryModal
        isOpen={showAddCategoryModal}
        onClose={() => setShowAddCategoryModal(false)}
        onSuccess={handleCategorySuccess}
      />
    </>
  );
}

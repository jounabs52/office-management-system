'use client';

import { useState, useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';

export default function DeleteExpenseModal({
  isOpen,
  onClose,
  onSuccess,
  expense,
  formatCurrency
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setLoading(false);
      setError('');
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
    if (!expense) return;
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/expenses/${expense.id}`, {
        method: 'DELETE',
        priority: 'high',
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete expense');
      }

      // Reset loading state before closing
      setLoading(false);
      // Close modal
      onClose();
      // Update in background
      onSuccess();
    } catch (err) {
      console.error('Error deleting expense:', err);
      setError(err.message || 'Failed to delete expense. Please try again.');
      setLoading(false);
    }
  };

  if (!isOpen || !expense) return null;

  return (
    <div
      className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#018790] text-white px-6 py-4 rounded-t-2xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="text-lg font-bold">Delete Expense</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="flex items-center justify-center w-16 h-16 mx-auto bg-red-100 rounded-full mb-4">
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>

          <p className="text-center text-sm text-neutral-700 mb-6">
            Are you sure you want to delete this expense? This action cannot be undone.
          </p>

          {/* Expense Details */}
          <div className="bg-neutral-50 rounded-lg p-4 space-y-2 mb-6">
            <div className="flex justify-between items-center">
              <span className="text-xs text-neutral-500">Title</span>
              <span className="text-sm font-medium text-neutral-900">
                {expense.title}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-neutral-500">Category</span>
              <span className="text-sm text-neutral-900">
                {expense.expense_categories?.name || '-'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-neutral-500">Amount</span>
              <span className="text-sm font-bold text-red-600">
                {formatCurrency(expense.amount)}
              </span>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2 border border-neutral-300 text-neutral-700 rounded-lg hover:bg-neutral-50 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={loading}
              className="flex-1 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Deleting...' : 'Delete Expense'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

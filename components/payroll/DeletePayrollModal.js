'use client';

import { useState, useEffect } from 'react';
import { X, AlertTriangle, Trash2 } from 'lucide-react';

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' }
];

export default function DeletePayrollModal({ isOpen, payroll, onClose, onPayrollDeleted }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setLoading(false);
      setError('');
    }
  }, [isOpen]);

  const handleDelete = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/payroll/${payroll.id}`, {
        method: 'DELETE',
        priority: 'high', // High priority for faster execution
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete payroll');
      }

      // Wait for successful database deletion before closing
      await onPayrollDeleted(); // Call success handler first to refresh data
      onClose(); // Only close modal after successful deletion from database
    } catch (error) {
      console.error('Error deleting payroll:', error);
      setError(error.message || 'Failed to delete payroll. Please try again.');
      setLoading(false); // Keep modal open on error
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  const getMonthName = (monthNum) => {
    const month = MONTHS.find(m => m.value === monthNum);
    return month ? month.label : monthNum;
  };

  if (!isOpen || !payroll) return null;

  const employeeName = payroll.employees
    ? `${payroll.employees.first_name} ${payroll.employees.last_name}`
    : 'Unknown Employee';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex items-center justify-center backdrop-blur-sm bg-white/30">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4">
        {/* Header */}
        <div className="p-6 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-neutral-900 mb-2">Delete Payroll Record</h2>
          <p className="text-sm text-neutral-600">
            Are you sure you want to delete this payroll record? This action cannot be undone.
          </p>
        </div>

        {/* Payroll Info */}
        <div className="px-6 pb-4">
          <div className="bg-neutral-50 rounded-xl p-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-neutral-500">Employee</span>
                <span className="text-sm font-medium text-neutral-900">{employeeName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-neutral-500">Period</span>
                <span className="text-sm font-medium text-neutral-900">
                  {getMonthName(payroll.month)} {payroll.year}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-neutral-500">Net Salary</span>
                <span className="text-sm font-bold text-[#018790]">{formatCurrency(payroll.net_salary)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="px-6 pb-4">
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="p-6 border-t border-neutral-200 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 text-sm font-medium text-neutral-700 bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleDelete}
            disabled={loading}
            className="px-6 py-2.5 text-sm font-medium text-white bg-[#018790] rounded-lg hover:bg-[#016b73] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                Delete
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { Receipt, Save, X } from 'lucide-react';

export default function ExpenseSettings() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    require_receipt: true,
    require_approval: true,
    auto_link_to_project: false,
    default_payment_method: 'bank_transfer',
    enable_recurring_expenses: true,
    max_expense_amount_without_approval: '50000'
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings?category=expense');
      if (response.ok) {
        const data = await response.json();
        if (data.settings && Object.keys(data.settings).length > 0) {
          setFormData(prev => ({
            ...prev,
            ...data.settings
          }));
        }
      }
    } catch (err) {
      console.error('Error fetching expense settings:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          category: 'expense',
          settings: formData
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Expense settings updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to update settings');
      }
    } catch (err) {
      setError('Failed to update settings');
      console.error('Error updating expense settings:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-neutral-200">
          <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
            <Receipt className="w-5 h-5 text-[#018790]" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Expense Settings</h2>
            <p className="text-sm text-neutral-500">Manage expense categories and rules</p>
          </div>
        </div>

        {success && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center justify-between">
            <span className="text-sm">{success}</span>
            <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center justify-between">
            <span className="text-sm">{error}</span>
            <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Expense Rules</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="require_receipt"
                  checked={formData.require_receipt}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Require receipt upload for all expenses</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="require_approval"
                  checked={formData.require_approval}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Require approval before recording expense</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="auto_link_to_project"
                  checked={formData.auto_link_to_project}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Auto-link expenses to projects when possible</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="enable_recurring_expenses"
                  checked={formData.enable_recurring_expenses}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Enable recurring expenses (rent, subscriptions)</span>
              </label>
            </div>
          </div>

          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Default Settings</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Default Payment Method</label>
                <select
                  name="default_payment_method"
                  value={formData.default_payment_method}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                >
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="debit_card">Debit Card</option>
                  <option value="cheque">Cheque</option>
                  <option value="jazzcash">JazzCash</option>
                  <option value="easypaisa">Easypaisa</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Max Amount Without Approval
                </label>
                <input
                  type="number"
                  name="max_expense_amount_without_approval"
                  value={formData.max_expense_amount_without_approval}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  min="0"
                  placeholder="50000"
                />
                <p className="text-xs text-neutral-500 mt-1">Expenses above this amount require approval</p>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-6 border-t border-neutral-200">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016b73] transition-colors disabled:opacity-50 inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

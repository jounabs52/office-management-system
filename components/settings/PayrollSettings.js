'use client';

import { useState, useEffect } from 'react';
import { DollarSign, Save, X } from 'lucide-react';

export default function PayrollSettings() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    pay_frequency: 'monthly',
    payment_day_of_month: '28',
    default_allowances: [],
    default_deductions: [],
    enable_overtime_calculation: true,
    enable_bonus: true,
    auto_generate_payslips: true
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings?category=payroll');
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
      console.error('Error fetching payroll settings:', err);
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
          category: 'payroll',
          settings: formData
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Payroll settings updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to update settings');
      }
    } catch (err) {
      setError('Failed to update settings');
      console.error('Error updating payroll settings:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-neutral-200">
          <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-[#018790]" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Payroll Rules</h2>
            <p className="text-sm text-neutral-500">Configure salary and bonus calculation settings</p>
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
          <h3 className="text-sm font-semibold text-neutral-900 mb-4">Salary Cycle</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Pay Frequency</label>
              <select
                name="pay_frequency"
                value={formData.pay_frequency}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              >
                <option value="monthly">Monthly</option>
                <option value="bi-weekly">Bi-Weekly</option>
                <option value="weekly">Weekly</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-2">Payment Day of Month</label>
              <input
                type="number"
                name="payment_day_of_month"
                value={formData.payment_day_of_month}
                onChange={handleChange}
                min="1"
                max="31"
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-neutral-200">
          <h3 className="text-sm font-semibold text-neutral-900 mb-3">Payroll Options</h3>
          <div className="space-y-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="enable_overtime_calculation"
                checked={formData.enable_overtime_calculation}
                onChange={handleChange}
                className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
              />
              <span className="text-sm text-neutral-700">Enable overtime calculation</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="enable_bonus"
                checked={formData.enable_bonus}
                onChange={handleChange}
                className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
              />
              <span className="text-sm text-neutral-700">Enable bonus payments</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="auto_generate_payslips"
                checked={formData.auto_generate_payslips}
                onChange={handleChange}
                className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
              />
              <span className="text-sm text-neutral-700">Auto-generate payslips</span>
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-6 border-t border-neutral-200">
          <button type="submit" disabled={loading} className="px-6 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016b73] transition-colors inline-flex items-center gap-2">
            <Save className="w-4 h-4" />
            Save Changes
          </button>
        </div>
      </form>
      </div>
    </div>
  );
}

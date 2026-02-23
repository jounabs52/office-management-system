'use client';

import { useState, useEffect } from 'react';
import { FileText, Save, X } from 'lucide-react';

export default function IncomeInvoiceSettings() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    invoice_prefix: 'INV-',
    invoice_starting_number: '1001',
    auto_generate_invoice_number: true,
    default_payment_terms_days: '30',
    default_tax_rate: '0',
    enable_late_fee: false,
    late_fee_percentage: '5',
    late_fee_grace_days: '7',
    invoice_footer_text: 'Thank you for your business!',
    show_company_logo_on_invoice: true,
    default_income_payment_method: 'bank_transfer'
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings?category=income_invoice');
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
      console.error('Error fetching income/invoice settings:', err);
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
          category: 'income_invoice',
          settings: formData
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Income & Invoice settings updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to update settings');
      }
    } catch (err) {
      setError('Failed to update settings');
      console.error('Error updating income/invoice settings:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-neutral-200">
          <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
            <FileText className="w-5 h-5 text-[#018790]" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Income & Invoice Settings</h2>
            <p className="text-sm text-neutral-500">Configure invoicing and income management settings</p>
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
          {/* Invoice Numbering */}
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Invoice Numbering</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Invoice Prefix</label>
                <input
                  type="text"
                  name="invoice_prefix"
                  value={formData.invoice_prefix}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  placeholder="INV-"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Starting Number</label>
                <input
                  type="number"
                  name="invoice_starting_number"
                  value={formData.invoice_starting_number}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  min="1"
                />
              </div>

              <div className="col-span-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="auto_generate_invoice_number"
                    checked={formData.auto_generate_invoice_number}
                    onChange={handleChange}
                    className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                  />
                  <span className="text-sm text-neutral-700">Auto-generate invoice numbers</span>
                </label>
              </div>
            </div>
          </div>

          {/* Payment Terms */}
          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Payment Terms</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Default Payment Terms (Days)</label>
                <input
                  type="number"
                  name="default_payment_terms_days"
                  value={formData.default_payment_terms_days}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Default Tax Rate (%)</label>
                <input
                  type="number"
                  name="default_tax_rate"
                  value={formData.default_tax_rate}
                  onChange={handleChange}
                  step="0.01"
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  min="0"
                  max="100"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Default Payment Method</label>
                <select
                  name="default_income_payment_method"
                  value={formData.default_income_payment_method}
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
                  <option value="nayapay">Nayapay</option>
                  <option value="sadapay">SadaPay</option>
                </select>
              </div>
            </div>
          </div>

          {/* Late Fee */}
          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Late Fee Settings</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="enable_late_fee"
                  checked={formData.enable_late_fee}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Enable late fee for overdue invoices</span>
              </label>

              {formData.enable_late_fee && (
                <div className="grid grid-cols-2 gap-4 mt-3">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">Late Fee (%)</label>
                    <input
                      type="number"
                      name="late_fee_percentage"
                      value={formData.late_fee_percentage}
                      onChange={handleChange}
                      step="0.1"
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      min="0"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">Grace Period (Days)</label>
                    <input
                      type="number"
                      name="late_fee_grace_days"
                      value={formData.late_fee_grace_days}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      min="0"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Invoice Appearance */}
          <div className="pt-6 border-t border-neutral-200">
            <h3 className="text-sm font-semibold text-neutral-900 mb-4">Invoice Appearance</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="show_company_logo_on_invoice"
                  checked={formData.show_company_logo_on_invoice}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                />
                <span className="text-sm text-neutral-700">Show company logo on invoices</span>
              </label>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">Invoice Footer Text</label>
                <textarea
                  name="invoice_footer_text"
                  value={formData.invoice_footer_text}
                  onChange={handleChange}
                  rows="2"
                  className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                  placeholder="Thank you for your business!"
                />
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

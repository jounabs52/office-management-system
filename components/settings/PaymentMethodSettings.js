'use client';

import { useState, useEffect } from 'react';
import { CreditCard, Save, X } from 'lucide-react';

export default function PaymentMethodSettings() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    enabled_payment_methods: [
      'cash',
      'bank_transfer',
      'jazzcash',
      'easypaisa',
      'credit_card',
      'debit_card',
      'cheque'
    ],
    default_payment_method: 'bank_transfer',
    require_transaction_id: true,
    bank_account_details: {
      bank_name: '',
      account_title: '',
      account_number: '',
      iban: '',
      branch_code: ''
    },
    mobile_wallet_details: {
      jazzcash_number: '',
      easypaisa_number: '',
      nayapay_number: '',
      sadapay_number: ''
    }
  });

  const paymentMethods = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'jazzcash', label: 'JazzCash' },
    { value: 'easypaisa', label: 'Easypaisa' },
    { value: 'nayapay', label: 'Nayapay' },
    { value: 'sadapay', label: 'SadaPay' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'debit_card', label: 'Debit Card' },
    { value: 'cheque', label: 'Cheque' }
  ];

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings?category=payment_methods');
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
      console.error('Error fetching payment method settings:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleNestedChange = (parent, field, value) => {
    setFormData(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }));
  };

  const handlePaymentMethodToggle = (method) => {
    setFormData(prev => ({
      ...prev,
      enabled_payment_methods: prev.enabled_payment_methods.includes(method)
        ? prev.enabled_payment_methods.filter(m => m !== method)
        : [...prev.enabled_payment_methods, method]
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
          category: 'payment_methods',
          settings: formData
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Payment method settings updated successfully!');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to update settings');
      }
    } catch (err) {
      setError('Failed to update settings');
      console.error('Error updating payment method settings:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-neutral-200">
          <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-[#018790]" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">Payment Methods</h2>
            <p className="text-sm text-neutral-500">Configure payment channels</p>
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
          {/* Enabled Payment Methods */}
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 mb-3">Enabled Payment Methods</h3>
            <div className="grid grid-cols-3 gap-3">
              {paymentMethods.map(method => (
                <label key={method.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.enabled_payment_methods.includes(method.value)}
                    onChange={() => handlePaymentMethodToggle(method.value)}
                    className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                  />
                  <span className="text-sm text-neutral-700">{method.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Default Payment Method */}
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
                  {paymentMethods
                    .filter(m => formData.enabled_payment_methods.includes(m.value))
                    .map(method => (
                      <option key={method.value} value={method.value}>
                        {method.label}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="require_transaction_id"
                    checked={formData.require_transaction_id}
                    onChange={handleChange}
                    className="w-4 h-4 text-[#018790] border-neutral-300 rounded focus:ring-[#018790]"
                  />
                  <span className="text-sm text-neutral-700">Require transaction ID</span>
                </label>
              </div>
            </div>
          </div>

          {/* Bank Account Details */}
          {formData.enabled_payment_methods.includes('bank_transfer') && (
            <div className="pt-6 border-t border-neutral-200">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">Bank Account Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Bank Name</label>
                  <input
                    type="text"
                    value={formData.bank_account_details.bank_name}
                    onChange={(e) => handleNestedChange('bank_account_details', 'bank_name', e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="e.g., HBL, UBL, MCB"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Account Title</label>
                  <input
                    type="text"
                    value={formData.bank_account_details.account_title}
                    onChange={(e) => handleNestedChange('bank_account_details', 'account_title', e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Account holder name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Account Number</label>
                  <input
                    type="text"
                    value={formData.bank_account_details.account_number}
                    onChange={(e) => handleNestedChange('bank_account_details', 'account_number', e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Account number"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">IBAN</label>
                  <input
                    type="text"
                    value={formData.bank_account_details.iban}
                    onChange={(e) => handleNestedChange('bank_account_details', 'iban', e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="PK..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">Branch Code</label>
                  <input
                    type="text"
                    value={formData.bank_account_details.branch_code}
                    onChange={(e) => handleNestedChange('bank_account_details', 'branch_code', e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Branch code"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Mobile Wallet Details */}
          {(formData.enabled_payment_methods.includes('jazzcash') ||
            formData.enabled_payment_methods.includes('easypaisa') ||
            formData.enabled_payment_methods.includes('nayapay') ||
            formData.enabled_payment_methods.includes('sadapay')) && (
            <div className="pt-6 border-t border-neutral-200">
              <h3 className="text-sm font-semibold text-neutral-900 mb-4">Mobile Wallet Details</h3>
              <div className="grid grid-cols-2 gap-4">
                {formData.enabled_payment_methods.includes('jazzcash') && (
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">JazzCash Number</label>
                    <input
                      type="text"
                      value={formData.mobile_wallet_details.jazzcash_number}
                      onChange={(e) => handleNestedChange('mobile_wallet_details', 'jazzcash_number', e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="03XXXXXXXXX"
                    />
                  </div>
                )}

                {formData.enabled_payment_methods.includes('easypaisa') && (
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">Easypaisa Number</label>
                    <input
                      type="text"
                      value={formData.mobile_wallet_details.easypaisa_number}
                      onChange={(e) => handleNestedChange('mobile_wallet_details', 'easypaisa_number', e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="03XXXXXXXXX"
                    />
                  </div>
                )}

                {formData.enabled_payment_methods.includes('nayapay') && (
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">Nayapay Number</label>
                    <input
                      type="text"
                      value={formData.mobile_wallet_details.nayapay_number}
                      onChange={(e) => handleNestedChange('mobile_wallet_details', 'nayapay_number', e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="03XXXXXXXXX"
                    />
                  </div>
                )}

                {formData.enabled_payment_methods.includes('sadapay') && (
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">SadaPay Number</label>
                    <input
                      type="text"
                      value={formData.mobile_wallet_details.sadapay_number}
                      onChange={(e) => handleNestedChange('mobile_wallet_details', 'sadapay_number', e.target.value)}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="03XXXXXXXXX"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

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

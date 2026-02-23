'use client';

import { useState } from 'react';
import { X, DollarSign, Plus } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

export default function RecordPaymentModal({ invoice, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    amount: '',
    payment_method: 'bank_transfer',
    payment_date: new Date().toISOString().split('T')[0],
    transaction_id: '',
    bank_name: '',
    remarks: ''
  });

  const paymentMethodOptions = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'jazzcash', label: 'JazzCash' },
    { value: 'easypaisa', label: 'Easypaisa' },
    { value: 'nayapay', label: 'NayaPay' },
    { value: 'sadapay', label: 'SadaPay' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'debit_card', label: 'Debit Card' },
    { value: 'cheque', label: 'Cheque' }
  ];

  // Calculate amounts
  const totalAmount = parseFloat(invoice.final_amount) || 0;
  const paidAmount = parseFloat(invoice.paid_amount) || 0;
  const remainingAmount = parseFloat(invoice.remaining_amount) || 0;
  const paymentAmount = parseFloat(formData.amount) || 0;

  // Calculate new values after payment
  const newPaidAmount = paidAmount + paymentAmount;
  const newRemainingAmount = Math.max(0, remainingAmount - paymentAmount);

  // Determine status
  const determineStatus = () => {
    if (newRemainingAmount === 0 && newPaidAmount >= totalAmount) {
      return 'paid';
    } else if (newPaidAmount > 0 && newRemainingAmount > 0) {
      return 'partial';
    } else {
      return 'pending';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (paymentAmount <= 0) {
        throw new Error('Payment amount must be greater than zero');
      }

      if (paymentAmount > remainingAmount) {
        throw new Error('Payment amount cannot exceed remaining amount');
      }

      // Create payment record
      const response = await fetch('/api/invoices/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoice_id: invoice.id,
          ...formData,
          income_type: 'project_payment',
          customer_name: invoice.customer_name,
          status: 'paid'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to record payment');
      }

      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError('');
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  return (
    <>
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      <div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <div
          className="bg-white w-full max-w-md rounded-xl shadow-2xl flex flex-col max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header - Fixed */}
          <div className="bg-[#018790] text-white px-5 py-4 flex justify-between items-center rounded-t-xl flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold">Record Payment</h2>
                <p className="text-xs text-white/80 truncate max-w-[180px]">{invoice.invoice_number}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white/80 hover:text-white transition-colors p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content - Scrollable */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto scrollbar-hide">
            <div className="p-5 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {/* Total Amount Summary */}
              <div className="p-4 bg-gradient-to-r from-[#018790]/10 to-[#018790]/5 rounded-xl border border-[#018790]/20">
                <div className="text-center">
                  <p className="text-xs text-gray-600 mb-1">Total Invoice Amount</p>
                  <p className="text-2xl font-bold text-[#018790]">Rs {formatCurrency(totalAmount)}</p>
                </div>
              </div>

              {/* Invoice Payment Section */}
              <div className="border border-blue-200 rounded-xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 border-b border-blue-200">
                  <div className="w-7 h-7 bg-blue-100 rounded-lg flex items-center justify-center">
                    <DollarSign className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <h3 className="font-semibold text-gray-800 text-sm">Invoice Payment</h3>
                </div>

                <div className="p-4 space-y-3 bg-white">
                  {/* Total Amount & Pending Amount Cards */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100">
                      <p className="text-xs text-gray-500 mb-1">Paid So Far</p>
                      <p className="text-lg font-bold text-emerald-600">Rs {formatCurrency(paidAmount)}</p>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-lg border border-orange-100">
                      <p className="text-xs text-gray-500 mb-1">Remaining Balance</p>
                      <p className={`text-lg font-bold ${remainingAmount > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                        Rs {formatCurrency(remainingAmount)}
                      </p>
                    </div>
                  </div>

                  {/* Add Payment Input */}
                  <div>
                    <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1.5">
                      <Plus className="w-3.5 h-3.5" />
                      Add Payment (PKR) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      name="amount"
                      value={formData.amount}
                      onChange={handleChange}
                      step="1"
                      min="0"
                      max={remainingAmount}
                      required
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent text-sm"
                      placeholder="Enter amount to add"
                    />
                    <p className="text-xs text-gray-500 mt-1">Maximum: Rs {formatCurrency(remainingAmount)}</p>
                  </div>

                  {/* Payment Date */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Payment Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="payment_date"
                      value={formData.payment_date}
                      onChange={handleChange}
                      required
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent text-sm"
                    />
                  </div>

                  {/* Payment Method */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Payment Method <span className="text-red-500">*</span>
                    </label>
                    <SearchableSelect
                      name="payment_method"
                      value={formData.payment_method}
                      onChange={handleChange}
                      options={paymentMethodOptions}
                      placeholder="Select method"
                      required
                    />
                  </div>

                  {/* Transaction ID */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Transaction ID / Reference
                    </label>
                    <input
                      type="text"
                      name="transaction_id"
                      value={formData.transaction_id}
                      onChange={handleChange}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent text-sm"
                      placeholder="Enter transaction reference"
                    />
                  </div>

                  {/* Bank Name - Conditional */}
                  {['bank_transfer', 'cheque'].includes(formData.payment_method) && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Bank Name
                      </label>
                      <input
                        type="text"
                        name="bank_name"
                        value={formData.bank_name}
                        onChange={handleChange}
                        className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent text-sm"
                        placeholder="Enter bank name"
                      />
                    </div>
                  )}

                  {/* Remarks */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Remarks
                    </label>
                    <textarea
                      name="remarks"
                      value={formData.remarks}
                      onChange={handleChange}
                      rows="2"
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none text-sm"
                      placeholder="Additional notes..."
                    />
                  </div>
                </div>
              </div>

              {/* Payment Summary */}
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                <p className="text-xs text-gray-500 text-center mb-3 font-medium uppercase tracking-wide">Payment Summary</p>
                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div className="text-center p-3 bg-white rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500 mb-1">New Paid Total</p>
                    <p className="text-lg font-bold text-green-600">Rs {formatCurrency(newPaidAmount)}</p>
                  </div>
                  <div className="text-center p-3 bg-white rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500 mb-1">New Remaining</p>
                    <p className="text-lg font-bold text-orange-600">Rs {formatCurrency(newRemainingAmount)}</p>
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1.5">New Status</p>
                  <span className={`inline-block px-4 py-1.5 rounded-full text-sm font-semibold ${
                    determineStatus() === 'paid'
                      ? 'bg-green-100 text-green-800'
                      : determineStatus() === 'partial'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {determineStatus().charAt(0).toUpperCase() + determineStatus().slice(1)}
                  </span>
                </div>
              </div>
            </div>
          </form>

          {/* Footer - Fixed */}
          <div className="px-5 py-4 border-t border-gray-200 flex justify-end gap-3 flex-shrink-0 bg-white rounded-b-xl">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium text-sm"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              className="px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors disabled:opacity-50 font-medium flex items-center gap-2 text-sm"
              disabled={loading}
            >
              {loading ? (
                'Recording...'
              ) : (
                <>
                  <DollarSign className="w-4 h-4" />
                  Record Payment
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

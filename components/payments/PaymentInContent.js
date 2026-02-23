'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Save, Receipt } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

const CACHE_KEYS = {
  CUSTOMERS: 'cached_customers_payin',
  CACHE_TIME: 'customers_payin_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function PaymentInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get('edit');
  const isEditMode = !!editId;

  const [customers, setCustomers] = useState([]);
  const [customerBalance, setCustomerBalance] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    payment_date: new Date().toISOString().split('T')[0],
    customer_id: '',
    payment_method: '',
    transaction_id: '',
    bank_name: '',
    amount: '',
    description: ''
  });

  const paymentMethods = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'jazzcash', label: 'JazzCash' },
    { value: 'easypaisa', label: 'EasyPaisa' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'debit_card', label: 'Debit Card' }
  ];

  // Fetch customers with caching
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        // Check cache first
        const cachedData = sessionStorage.getItem(CACHE_KEYS.CUSTOMERS);
        const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);
        const now = Date.now();

        if (cachedData && cacheTime && (now - parseInt(cacheTime)) < CACHE_DURATION) {
          setCustomers(JSON.parse(cachedData));
          return;
        }

        // Fetch from API
        const response = await fetch('/api/customers', {
          priority: 'high',
          cache: 'no-store'
        });
        if (response.ok) {
          const data = await response.json();
          const customersList = data.customers || [];
          setCustomers(customersList);

          // Cache the data
          sessionStorage.setItem(CACHE_KEYS.CUSTOMERS, JSON.stringify(customersList));
          sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, now.toString());
        }
      } catch (error) {
        console.error('Error fetching customers:', error);
      }
    };

    fetchCustomers();
  }, []);

  // Fetch payment data when in edit mode (instant, no loading state)
  useEffect(() => {
    const fetchPaymentData = async () => {
      if (!isEditMode || !editId) return;

      try {
        const response = await fetch(`/api/payments/${editId}`, {
          priority: 'high',
          cache: 'no-store'
        });
        if (response.ok) {
          const data = await response.json();
          const payment = data.payment;

          // Pre-fill form with existing payment data
          setFormData({
            payment_date: payment.payment_date || new Date().toISOString().split('T')[0],
            customer_id: payment.customer_id || '',
            payment_method: payment.payment_method || '',
            transaction_id: payment.transaction_id || '',
            bank_name: payment.bank_name || '',
            amount: payment.amount || '',
            description: payment.description || ''
          });
        } else {
          alert('Failed to load payment data');
          router.push('/payments/history');
        }
      } catch (error) {
        console.error('Error fetching payment:', error);
        alert('Failed to load payment data');
        router.push('/payments/history');
      }
    };

    fetchPaymentData();
  }, [isEditMode, editId, router]);

  // Fetch customer balance when customer is selected
  useEffect(() => {
    const fetchCustomerBalance = async () => {
      if (!formData.customer_id) {
        setCustomerBalance(null);
        return;
      }

      setLoadingBalance(true);
      try {
        const response = await fetch(`/api/customers/${formData.customer_id}/balance`, {
          priority: 'high',
          cache: 'no-store'
        });
        if (response.ok) {
          const data = await response.json();
          setCustomerBalance(data);
        } else {
          setCustomerBalance(null);
        }
      } catch (error) {
        console.error('Error fetching customer balance:', error);
        setCustomerBalance(null);
      } finally {
        setLoadingBalance(false);
      }
    };

    fetchCustomerBalance();
  }, [formData.customer_id]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  // Check if payment method needs additional fields
  const needsTransactionDetails = ['bank_transfer', 'jazzcash', 'easypaisa', 'credit_card', 'debit_card'].includes(formData.payment_method);
  const needsBankName = ['bank_transfer', 'cheque'].includes(formData.payment_method);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Prevent double submission
    if (submitting) return;

    // Validation
    if (!formData.payment_date) {
      alert('Date is required');
      return;
    }

    if (!formData.customer_id) {
      alert('Please select a customer');
      return;
    }

    if (!formData.payment_method) {
      alert('Please select a payment method');
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    setSubmitting(true);

    try {
      const url = isEditMode ? `/api/payments/${editId}` : '/api/payments';
      const method = isEditMode ? 'PUT' : 'POST';

      // Submit request with optimized settings
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
        priority: 'high',
        cache: 'no-store'
      });

      const data = await response.json();

      if (!response.ok) {
        // Show detailed error to user
        const errorMessage = data.error || `Failed to ${isEditMode ? 'update' : 'record'} payment`;
        const errorDetails = data.details ? `\n\nDetails: ${data.details}` : '';
        alert(errorMessage + errorDetails);
        console.error(`Error ${isEditMode ? 'updating' : 'recording'} payment:`, data);
        setSubmitting(false);
        return;
      }

      // Success - redirect immediately without waiting
      router.push('/payments/history');

    } catch (error) {
      console.error(`Error ${isEditMode ? 'updating' : 'recording'} payment:`, error);
      const errorMessage = error?.message || 'Unknown error occurred';
      alert(`Failed to ${isEditMode ? 'update' : 'record'} payment.\n\nError: ${errorMessage}\n\nPlease check your database connection and try again.`);
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 min-h-screen overflow-y-auto scrollbar-hide">
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      <div className="flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/payments/history')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-neutral-900">
                {isEditMode ? 'Edit Payment' : 'Payment In'}
              </h1>
              <p className="text-sm text-neutral-500">
                {isEditMode ? 'Update payment details' : 'Record payment received from customer'}
              </p>
            </div>
          </div>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
          >
            <Save className="w-4 h-4" />
            {submitting ? 'Saving...' : (isEditMode ? 'Update Payment' : 'Save Payment')}
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="grid grid-cols-3 gap-4">
          {/* Left Column - Payment Details */}
          <div className="col-span-2 flex flex-col gap-4">
            {/* Payment Details */}
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <h2 className="text-base font-semibold text-gray-800 mb-3 pb-2 border-b border-[#018790]">
                Payment Details
              </h2>
              <div className="grid grid-cols-2 gap-4">
                {/* Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="payment_date"
                    value={formData.payment_date}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    required
                  />
                </div>

                {/* Customer */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Customer <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    name="customer_id"
                    value={formData.customer_id}
                    onChange={handleInputChange}
                    options={[
                      { value: '', label: 'Select Customer' },
                      ...customers.map(c => ({
                        value: c.id,
                        label: c.business_name ? `${c.name} (${c.business_name})` : c.name
                      }))
                    ]}
                    placeholder="Search customers..."
                  />
                </div>

                {/* Customer Balance - shown when customer is selected */}
                {formData.customer_id && (
                  <div className="col-span-2">
                    <div className="bg-gradient-to-r from-[#E6F7F7] to-blue-50 border border-[#018790]/30 rounded-lg px-4 py-3">
                      {loadingBalance ? (
                        <div className="flex items-center gap-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#018790]"></div>
                          <p className="text-sm text-[#018790]">Loading balance...</p>
                        </div>
                      ) : customerBalance ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700">Outstanding Balance:</span>
                            <span className="text-xl font-bold text-[#018790]">
                              {formatCurrency(customerBalance.outstanding_balance)}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#018790]/20">
                            <div className="flex flex-col">
                              <span className="text-xs text-gray-500">Total Sales</span>
                              <span className="text-sm font-semibold text-gray-700">
                                {formatCurrency(customerBalance.total_sales || 0)}
                              </span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-xs text-gray-500">Total Paid</span>
                              <span className="text-sm font-semibold text-green-600">
                                {formatCurrency(customerBalance.total_paid || 0)}
                              </span>
                            </div>
                          </div>
                          {customerBalance.unpaid_sales_count > 0 && (
                            <div className="text-xs text-orange-600 pt-1">
                              {customerBalance.unpaid_sales_count} unpaid sale{customerBalance.unpaid_sales_count > 1 ? 's' : ''}
                            </div>
                          )}

                          {/* Individual Sales Table */}
                          {customerBalance.sales && customerBalance.sales.length > 0 && (
                            <div className="pt-3 border-t border-[#018790]/20">
                              <h3 className="text-xs font-semibold text-gray-700 mb-2">Sales Details:</h3>
                              <div className="rounded border border-gray-200">
                                <table className="w-full text-xs">
                                  <thead className="bg-gray-50">
                                    <tr>
                                      <th className="px-2 py-1.5 text-left font-semibold text-gray-600">Invoice</th>
                                      <th className="px-2 py-1.5 text-left font-semibold text-gray-600">Date</th>
                                      <th className="px-2 py-1.5 text-right font-semibold text-gray-600">Amount</th>
                                      <th className="px-2 py-1.5 text-center font-semibold text-gray-600">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-gray-100 bg-white">
                                    {customerBalance.sales.map((sale) => (
                                      <tr key={sale.id} className="hover:bg-gray-50">
                                        <td className="px-2 py-1.5 text-gray-700 font-medium">{sale.invoice_number}</td>
                                        <td className="px-2 py-1.5 text-gray-600">
                                          {new Date(sale.sale_date).toLocaleDateString('en-US', {
                                            month: 'short',
                                            day: 'numeric',
                                            year: 'numeric'
                                          })}
                                        </td>
                                        <td className="px-2 py-1.5 text-right font-semibold text-gray-700">
                                          {formatCurrency(sale.amount)}
                                        </td>
                                        <td className="px-2 py-1.5 text-center">
                                          {sale.payment_status === 'paid' ? (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-100 text-green-700">
                                              Paid
                                            </span>
                                          ) : sale.payment_status === 'partial' ? (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700">
                                              Partial
                                            </span>
                                          ) : (
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-yellow-100 text-yellow-700">
                                              Unpaid
                                            </span>
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center justify-center">
                          <p className="text-sm text-gray-600">No outstanding balance</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Payment Method */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payment Method <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    name="payment_method"
                    value={formData.payment_method}
                    onChange={handleInputChange}
                    options={[
                      { value: '', label: 'Select Payment Method' },
                      ...paymentMethods
                    ]}
                    placeholder="Select method..."
                  />
                </div>

                {/* Amount */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Amount <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="amount"
                    value={formData.amount}
                    onChange={handleInputChange}
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Enter amount"
                    required
                  />
                </div>

                {/* Transaction ID - shown for digital/card payments */}
                {needsTransactionDetails && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Transaction ID
                    </label>
                    <input
                      type="text"
                      name="transaction_id"
                      value={formData.transaction_id}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="Enter transaction ID"
                    />
                  </div>
                )}

                {/* Bank Name - shown for bank transfer and cheque */}
                {needsBankName && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      name="bank_name"
                      value={formData.bank_name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      placeholder="Enter bank name"
                    />
                  </div>
                )}

                {/* Description - Full Width */}
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows="3"
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                    placeholder="Enter payment description or notes..."
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Summary */}
          <div className="flex flex-col gap-4">
            {/* Payment Summary */}
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <h2 className="text-base font-semibold text-gray-800 mb-3 pb-2 border-b border-[#018790]">
                Payment Summary
              </h2>

              <div className="space-y-3">
                {/* Receipt Icon */}
                <div className="flex justify-center py-4">
                  <div className="w-16 h-16 bg-[#E6F7F7] rounded-full flex items-center justify-center">
                    <Receipt className="w-8 h-8 text-[#018790]" />
                  </div>
                </div>

                {/* Summary Details */}
                <div className="space-y-2 pt-2 border-t border-gray-200">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Date:</span>
                    <span className="font-medium">{formData.payment_date || '-'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Customer:</span>
                    <span className="font-medium">
                      {formData.customer_id
                        ? customers.find(c => c.id == formData.customer_id)?.name || '-'
                        : '-'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Method:</span>
                    <span className="font-medium capitalize">
                      {formData.payment_method
                        ? paymentMethods.find(m => m.value === formData.payment_method)?.label || formData.payment_method
                        : '-'}
                    </span>
                  </div>
                  {formData.transaction_id && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Transaction ID:</span>
                      <span className="font-medium text-[#018790]">{formData.transaction_id}</span>
                    </div>
                  )}
                  {formData.bank_name && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Bank:</span>
                      <span className="font-medium">{formData.bank_name}</span>
                    </div>
                  )}
                </div>

                {/* Total Amount */}
                <div className="pt-3 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="text-base font-semibold text-gray-800">Total Amount:</span>
                    <span className="text-xl font-bold text-[#018790]">
                      {formatCurrency(formData.amount)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => router.push('/payments/history')}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 px-4 py-2.5 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
              >
                {submitting ? 'Saving...' : (isEditMode ? 'Update' : 'Save')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

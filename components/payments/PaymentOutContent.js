'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Receipt, CheckCircle, XCircle, Info } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

const CACHE_KEYS = {
  EXPENSE_TITLES: 'cached_expense_titles',
  CACHE_TIME: 'expense_titles_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Toast Notification Component
function Toast({ message, type, onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const styles = {
    success: 'bg-green-50 border-l-4 border-green-500 text-green-800',
    error: 'bg-red-50 border-l-4 border-red-500 text-red-800',
    info: 'bg-blue-50 border-l-4 border-blue-500 text-blue-800',
    warning: 'bg-orange-50 border-l-4 border-orange-500 text-orange-800'
  };

  const icons = {
    success: <CheckCircle className="w-5 h-5 text-green-500" />,
    error: <XCircle className="w-5 h-5 text-red-500" />,
    info: <Info className="w-5 h-5 text-blue-500" />,
    warning: <Info className="w-5 h-5 text-orange-500" />
  };

  return (
    <div className={`fixed top-4 right-4 z-[999999] max-w-md w-full shadow-lg rounded-lg p-4 ${styles[type]} animate-slide-in`}>
      <div className="flex items-start gap-3">
        {icons[type]}
        <div className="flex-1">
          <p className="text-sm font-medium">{message}</p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <XCircle className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function PaymentOutContent() {
  const router = useRouter();
  const [expenseTitles, setExpenseTitles] = useState([]);
  const [expenseBalance, setExpenseBalance] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState(null);
  const [toast, setToast] = useState(null);

  const [formData, setFormData] = useState({
    payment_date: new Date().toISOString().split('T')[0],
    title: '',
    expense_id: '',
    payee_name: '',
    payment_method: '',
    transaction_id: '',
    bank_name: '',
    amount: '',
    description: ''
  });
  const [selectedExpense, setSelectedExpense] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  const paymentMethods = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'jazzcash', label: 'JazzCash' },
    { value: 'easypaisa', label: 'EasyPaisa' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'debit_card', label: 'Debit Card' }
  ];

  // Check for edit mode and load expense data
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const editId = searchParams.get('edit');

    if (editId) {
      setIsEditMode(true);
      setEditingExpenseId(editId);

      // Fetch the expense data
      const fetchExpenseData = async () => {
        try {
          const response = await fetch(`/api/expenses/${editId}`);
          if (response.ok) {
            const data = await response.json();
            const expense = data.expense;

            // Prefill form with expense data
            setFormData({
              payment_date: expense.expense_date || new Date().toISOString().split('T')[0],
              title: expense.title || '',
              payee_name: expense.vendor_name || '',
              payment_method: expense.payment_method || '',
              transaction_id: expense.transaction_id || '',
              bank_name: expense.bank_name || '',
              amount: expense.amount || '',
              description: expense.description || ''
            });
          }
        } catch (error) {
          console.error('Error fetching expense data:', error);
        }
      };

      fetchExpenseData();
    }
  }, []);

  // Fetch unique expense titles with caching
  useEffect(() => {
    const fetchExpenseTitles = async () => {
      try {
        // Check cache first
        const cachedData = sessionStorage.getItem(CACHE_KEYS.EXPENSE_TITLES);
        const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);
        const now = Date.now();

        if (cachedData && cacheTime && (now - parseInt(cacheTime)) < CACHE_DURATION) {
          setExpenseTitles(JSON.parse(cachedData));
          return;
        }

        // Fetch from API
        const response = await fetch('/api/expenses', {
          priority: 'high',
          cache: 'no-store'
        });
        if (response.ok) {
          const data = await response.json();
          const expenses = data.expenses || [];

          // Get unique titles
          const uniqueTitles = [...new Set(expenses.map(exp => exp.title))].filter(Boolean);
          const titlesArray = uniqueTitles.map(title => ({ value: title, label: title }));
          setExpenseTitles(titlesArray);

          // Cache the data
          sessionStorage.setItem(CACHE_KEYS.EXPENSE_TITLES, JSON.stringify(titlesArray));
          sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, now.toString());
        }
      } catch (error) {
        console.error('Error fetching expense titles:', error);
      }
    };

    fetchExpenseTitles();
  }, []);

  // Fetch expense balance when title is selected
  useEffect(() => {
    const fetchExpenseBalance = async () => {
      if (!formData.title) {
        setExpenseBalance(null);
        setSelectedExpense(null);
        setFormData(prev => ({ ...prev, expense_id: '', amount: '' }));
        return;
      }

      setLoadingBalance(true);
      try {
        const response = await fetch(`/api/expenses/balance?title=${encodeURIComponent(formData.title)}`, {
          priority: 'high',
          cache: 'no-store'
        });
        if (response.ok) {
          const data = await response.json();
          setExpenseBalance(data);

          // Auto-select if there's only one unpaid/partial expense
          const unpaidExpenses = (data.expenses || []).filter(exp => exp.status !== 'paid');
          if (unpaidExpenses.length === 1) {
            const expense = unpaidExpenses[0];
            setFormData(prev => ({
              ...prev,
              expense_id: expense.id,
              amount: expense.remaining_amount.toString()
            }));
            setSelectedExpense(expense);
          } else {
            // Reset selection if multiple expenses
            setFormData(prev => ({ ...prev, expense_id: '', amount: '' }));
            setSelectedExpense(null);
          }
        }
      } catch (error) {
        console.error('Error fetching expense balance:', error);
      } finally {
        setLoadingBalance(false);
      }
    };

    fetchExpenseBalance();
  }, [formData.title]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle title selection
  const handleTitleChange = (e) => {
    const selectedTitle = e.target.value;
    setFormData(prev => ({
      ...prev,
      title: selectedTitle,
      // Optionally auto-fill description based on title
      description: prev.description || `Payment for ${selectedTitle}`
    }));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount || 0);
  };

  // Check if payment method needs additional fields
  const needsTransactionDetails = ['bank_transfer', 'jazzcash', 'easypaisa', 'credit_card', 'debit_card'].includes(formData.payment_method);
  const needsBankName = ['bank_transfer', 'cheque'].includes(formData.payment_method);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation
    if (!formData.payment_date) {
      showToast('Date is required', 'error');
      return;
    }

    if (!formData.title?.trim()) {
      showToast('Please select an expense title', 'error');
      return;
    }

    if (!formData.expense_id) {
      showToast('Please select an expense from the table by clicking on it', 'warning');
      return;
    }

    if (!formData.payment_method) {
      showToast('Please select a payment method', 'error');
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }

    try {
      const paymentData = {
        expense_id: formData.expense_id,
        payment_date: formData.payment_date,
        payment_method: formData.payment_method,
        transaction_id: formData.transaction_id || null,
        bank_name: formData.bank_name || null,
        amount: parseFloat(formData.amount),
        payee_name: formData.payee_name?.trim() || formData.title,
        description: formData.description || `Payment for ${formData.title}`
      };

      const response = await fetch('/api/expenses/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentData),
        priority: 'high'
      });

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = data.error || 'Failed to process payment';
        showToast(errorMessage, 'error');
        console.error('Error processing payment:', data);
        return;
      }

      // Success - show toast and redirect
      showToast(`Payment processed successfully! Expense status: ${data.expense_status}`, 'success');
      setTimeout(() => {
        router.push('/payments/history');
      }, 1500);

    } catch (error) {
      console.error('Error recording payment out:', error);
      showToast('Failed to record payment. Please try again.', 'error');
    }
  };

  return (
    <div className="p-6 min-h-screen overflow-y-auto scrollbar-hide">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @keyframes slide-in {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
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
              <h1 className="text-xl font-bold text-neutral-900">Payment Out</h1>
              <p className="text-sm text-neutral-500">
                {isEditMode ? 'Edit payment made to supplier/vendor' : 'Record payment made to supplier/vendor'}
              </p>
            </div>
          </div>
          <button
            onClick={handleSubmit}
            className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium"
          >
            <Save className="w-4 h-4" />
            {isEditMode ? 'Update Payment' : 'Save Payment'}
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

                {/* Expense Title */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expense Title <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    name="title"
                    value={formData.title}
                    onChange={handleTitleChange}
                    options={[
                      { value: '', label: 'Select Expense Title' },
                      ...expenseTitles
                    ]}
                    placeholder="Select expense title..."
                  />
                </div>
              </div>

              {/* Expense Balance - shown when title is selected */}
              {formData.title && (
                <div className="relative mt-4 z-10">
                  <div className="bg-gradient-to-r from-[#FFF5F5] to-red-50 border border-red-300 rounded-lg px-4 py-3 shadow-lg">
                    {loadingBalance ? (
                      <div className="flex items-center gap-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                        <p className="text-sm text-red-600">Loading balance...</p>
                      </div>
                    ) : expenseBalance ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">Pending Amount:</span>
                          <span className="text-xl font-bold text-red-600">
                            {formatCurrency(expenseBalance.pending_amount || 0)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-red-300/20">
                          <div className="flex flex-col">
                            <span className="text-xs text-gray-500">Total Expenses</span>
                            <span className="text-sm font-semibold text-gray-700">
                              {formatCurrency(expenseBalance.total_amount || 0)}
                            </span>
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs text-gray-500">Already Paid</span>
                            <span className="text-sm font-semibold text-green-600">
                              {formatCurrency(expenseBalance.paid_amount || 0)}
                            </span>
                          </div>
                        </div>
                        {expenseBalance.pending_count > 0 && (
                          <div className="pt-1">
                            <p className="text-xs text-orange-600 font-medium">
                              {expenseBalance.pending_count} pending bill{expenseBalance.pending_count > 1 ? 's' : ''}
                            </p>
                          </div>
                        )}

                        {/* Individual Expenses Table - Selectable */}
                        {expenseBalance.expenses && expenseBalance.expenses.length > 0 && (
                          <div className="pt-3 border-t border-red-300/20">
                            <h3 className="text-xs font-semibold text-gray-700 mb-1">Expense Details:</h3>
                            <p className="text-xs text-orange-600 font-medium mb-2">
                              👆 Click on a row below to select which expense to pay
                            </p>
                            <div className="rounded border border-gray-200">
                              <table className="w-full text-xs">
                                <thead className="bg-gray-50">
                                  <tr>
                                    <th className="px-2 py-1.5 text-center font-semibold text-gray-600 w-8">Select</th>
                                    <th className="px-2 py-1.5 text-left font-semibold text-gray-600">Date</th>
                                    <th className="px-2 py-1.5 text-right font-semibold text-gray-600">Amount</th>
                                    <th className="px-2 py-1.5 text-center font-semibold text-gray-600">Status</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 bg-white">
                                  {expenseBalance.expenses
                                    .filter(exp => exp.status !== 'paid')
                                    .map((expense) => (
                                    <tr
                                      key={expense.id}
                                      className={`cursor-pointer transition-all ${
                                        formData.expense_id === expense.id
                                          ? 'bg-[#E6F7F7] hover:bg-[#D0F0F0] ring-2 ring-[#018790] ring-inset'
                                          : 'hover:bg-gray-50'
                                      }`}
                                      onClick={() => {
                                        setFormData(prev => ({
                                          ...prev,
                                          expense_id: expense.id,
                                          amount: expense.remaining_amount.toString()
                                        }));
                                        setSelectedExpense(expense);
                                      }}
                                    >
                                      <td className="px-2 py-1.5 text-center">
                                        <input
                                          type="radio"
                                          name="expense_select"
                                          checked={formData.expense_id === expense.id}
                                          onChange={() => {}}
                                          className="cursor-pointer accent-[#018790]"
                                        />
                                      </td>
                                      <td className="px-2 py-1.5 text-gray-600">
                                        {new Date(expense.expense_date).toLocaleDateString('en-US', {
                                          month: 'short',
                                          day: 'numeric',
                                          year: 'numeric'
                                        })}
                                      </td>
                                      <td className="px-2 py-1.5 text-right font-semibold text-gray-700">
                                        {formatCurrency(expense.remaining_amount)}
                                      </td>
                                      <td className="px-2 py-1.5 text-center">
                                        {expense.status === 'partial' ? (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-orange-100 text-orange-700">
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
                            {selectedExpense && (
                              <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs">
                                <p className="text-blue-700">
                                  <strong>Selected:</strong> {new Date(selectedExpense.expense_date).toLocaleDateString()} -
                                  Remaining: {formatCurrency(selectedExpense.remaining_amount || 0)}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center py-2">
                        <p className="text-sm text-gray-600">No expenses found for "{formData.title}"</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 mt-4">

                {/* Payee Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Payee Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="payee_name"
                    value={formData.payee_name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Enter payee name"
                    required
                  />
                </div>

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
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                    <Receipt className="w-8 h-8 text-red-600" />
                  </div>
                </div>

                {/* Summary Details */}
                <div className="space-y-2 pt-2 border-t border-gray-200">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Date:</span>
                    <span className="font-medium">{formData.payment_date || '-'}</span>
                  </div>
                  {formData.title && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Title:</span>
                      <span className="font-medium text-[#018790]">{formData.title}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Payee:</span>
                    <span className="font-medium">{formData.payee_name || '-'}</span>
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
                    <span className="text-xl font-bold text-red-600">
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
                className="flex-1 px-4 py-2.5 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

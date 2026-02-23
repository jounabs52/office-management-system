'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Eye, Edit2, Trash2, Receipt, DollarSign, ArrowUpCircle, ArrowDownCircle, X, CheckCircle, XCircle, Info } from 'lucide-react';
import SearchableSelect from '../SearchableSelect';

// Cache keys for sessionStorage
const CACHE_KEYS = {
  PAYMENTS: 'cached_payments_history',
  CACHE_TIME: 'payments_cache_time'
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
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function PaymentHistoryContent() {
  const router = useRouter();
  const [payments, setPayments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
  }, []);

  const paymentMethods = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'jazzcash', label: 'JazzCash' },
    { value: 'easypaisa', label: 'EasyPaisa' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'debit_card', label: 'Debit Card' }
  ];

  // Load cached data immediately for faster initial render
  const loadCachedData = () => {
    try {
      const cachedPayments = sessionStorage.getItem(CACHE_KEYS.PAYMENTS);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);

      const isCacheValid = cacheTime && (Date.now() - parseInt(cacheTime)) < CACHE_DURATION;

      if (isCacheValid && cachedPayments) {
        setPayments(JSON.parse(cachedPayments));
        return true;
      }
      return false;
    } catch (e) {
      console.log('Cache load error:', e);
      return false;
    }
  };

  const fetchAllData = async () => {
    try {
      // Fetch payments
      const paymentsRes = await fetch('/api/payments', { priority: 'high', cache: 'no-store' });

      let allPayments = [];

      // Process all payment records (both In and Out)
      if (paymentsRes.ok) {
        const data = await paymentsRes.json();
        allPayments = (data.payments || []).map(p => {
          // For Payment In (from customers)
          if (p.payment_type === 'in') {
            return {
              ...p,
              payment_type: 'in',
              party_name: p.customers?.name || p.party_name || 'Unknown',
              party_business: p.customers?.business_name || '',
              party_type: 'Customer'
            };
          }
          // For Payment Out (to suppliers/expenses)
          else if (p.payment_type === 'out') {
            return {
              ...p,
              payment_type: 'out',
              party_name: p.party_name || 'Supplier/Vendor',
              party_business: '',
              party_type: 'Supplier/Vendor'
            };
          }
          return p;
        });
      }

      // Sort by payment date (newest first)
      allPayments.sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date));

      setPayments(allPayments);

      // Cache the data
      try {
        sessionStorage.setItem(CACHE_KEYS.PAYMENTS, JSON.stringify(allPayments));
        sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
      } catch (e) {}
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  useEffect(() => {
    const hasCachedData = loadCachedData();
    if (!hasCachedData) {
      fetchAllData();
    } else {
      // Refresh in background
      fetchAllData();
    }
  }, []);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Handler functions
  const handleView = (payment) => {
    setSelectedPayment(payment);
    setViewModalOpen(true);
  };

  const handleEdit = (payment) => {
    if (payment.payment_type === 'in') {
      router.push(`/payments/payment-in?edit=${payment.id}`);
    } else {
      // For Payment Out (expenses), use the expense_id
      const expenseId = payment.expense_id || payment.id;
      router.push(`/payments/payment-out?edit=${expenseId}`);
    }
  };

  const handleDeleteClick = (payment) => {
    setPaymentToDelete(payment);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!paymentToDelete) return;

    try {
      let endpoint;
      let recordId;

      if (paymentToDelete.payment_type === 'in') {
        // Delete from payments table
        endpoint = '/api/payments';
        recordId = paymentToDelete.id;
      } else {
        // Delete from expenses table
        endpoint = '/api/expenses';
        recordId = paymentToDelete.expense_id || paymentToDelete.id;
      }

      const response = await fetch(`${endpoint}/${recordId}`, {
        method: 'DELETE',
        priority: 'high',
      });

      if (!response.ok) {
        throw new Error('Failed to delete payment');
      }

      // Close modal immediately and update optimistically
      setDeleteConfirmOpen(false);
      setPaymentToDelete(null);
      setPayments(prev => prev.filter(p => p.id !== paymentToDelete.id));

      // Refresh in background
      fetchAllData();
    } catch (error) {
      console.error('Error deleting payment:', error);
      showToast('Failed to delete payment. Please try again.', 'error');
    }
  };

  const getMethodBadge = (method) => {
    const label = paymentMethods.find(m => m.value === method)?.label || method;
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-200">
        {label}
      </span>
    );
  };

  const getTypeBadge = (type) => {
    if (type === 'in') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
          <ArrowDownCircle className="w-3 h-3" />
          In
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
        <ArrowUpCircle className="w-3 h-3" />
        Out
      </span>
    );
  };

  // Filter payments with memoization
  const filteredPayments = useMemo(() => {
    return payments.filter(payment => {
      const matchesSearch = !searchTerm ||
        payment.party_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.party_business?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.transaction_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.description?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesType = !filterType || payment.payment_type === filterType;
      const matchesMethod = !filterMethod || payment.payment_method === filterMethod;

      const matchesDate = (!dateFrom || new Date(payment.payment_date) >= new Date(dateFrom)) &&
        (!dateTo || new Date(payment.payment_date) <= new Date(dateTo));

      return matchesSearch && matchesType && matchesMethod && matchesDate;
    });
  }, [payments, searchTerm, filterType, filterMethod, dateFrom, dateTo]);

  // Calculate stats with memoization
  const { totalTransactions, payInCount, payOutCount, amountIn, amountOut } = useMemo(() => {
    return {
      totalTransactions: filteredPayments.length,
      payInCount: filteredPayments.filter(p => p.payment_type === 'in').length,
      payOutCount: filteredPayments.filter(p => p.payment_type === 'out').length,
      amountIn: filteredPayments
        .filter(p => p.payment_type === 'in')
        .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0),
      amountOut: filteredPayments
        .filter(p => p.payment_type === 'out')
        .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)
    };
  }, [filteredPayments]);

  return (
    <div className="space-y-3 md:space-y-4 overflow-x-hidden mt-5 pr-6">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      <style jsx global>{`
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
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">Payment History</h1>
          <p className="text-sm text-neutral-500 mt-1">View all payment transactions</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => router.push('/payments/payment-in')}
            className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium text-sm"
          >
            <ArrowDownCircle className="w-4 h-4" />
            Payment In
          </button>
          <button
            onClick={() => router.push('/payments/payment-out')}
            className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium text-sm"
          >
            <ArrowUpCircle className="w-4 h-4" />
            Payment Out
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 md:gap-4">
        <div className="bg-gradient-to-br from-[#E6F7F7] to-white rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Total Txns</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{totalTransactions}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <Receipt className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-[#E6F7F7] to-white rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Pay In</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{payInCount}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <ArrowDownCircle className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-[#E6F7F7] to-white rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Pay Out</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{payOutCount}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <ArrowUpCircle className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-[#E6F7F7] to-white rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Amount In</p>
              <p className="text-lg md:text-xl font-bold text-[#018790] mt-1">{formatCurrency(amountIn)}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-[#E6F7F7] to-white rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Amount Out</p>
              <p className="text-lg md:text-xl font-bold text-[#018790] mt-1">{formatCurrency(amountOut)}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-neutral-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
          <div>
            <SearchableSelect
              name="filterType"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              options={[
                { value: '', label: 'All Transactions' },
                { value: 'in', label: 'Payment In' },
                { value: 'out', label: 'Payment Out' }
              ]}
              placeholder="All Transactions"
            />
          </div>
          <div>
            <SearchableSelect
              name="filterMethod"
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              options={[
                { value: '', label: 'All Methods' },
                ...paymentMethods
              ]}
              placeholder="All Methods"
            />
          </div>
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search by party, transaction ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
            />
          </div>
          <div>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              placeholder="From Date"
            />
          </div>
          <div>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              placeholder="To Date"
            />
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
        {filteredPayments.length === 0 ? (
          <div className="p-8 text-center text-neutral-500">
            <Receipt className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>No transactions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-hide" style={{ maxWidth: '100%' }}>
            <table className="min-w-full" style={{ width: 'max-content' }}>
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Party</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Method</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Reference</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Amount</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredPayments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-neutral-600 whitespace-nowrap">{formatDate(payment.payment_date)}</td>
                    <td className="px-4 py-3">{getTypeBadge(payment.payment_type)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div>
                        <p className="text-sm font-medium text-neutral-900">{payment.party_name}</p>
                        <p className="text-xs text-neutral-500">{payment.party_type}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">{getMethodBadge(payment.payment_method)}</td>
                    <td className="px-4 py-3 text-sm text-neutral-600 whitespace-nowrap">{payment.transaction_id || '-'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className={`text-sm font-bold ${payment.payment_type === 'in' ? 'text-green-600' : 'text-red-600'}`}>
                        {payment.payment_type === 'in' ? '+' : '-'}{formatCurrency(payment.amount)}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleView(payment)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                          title="View"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(payment)}
                          className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(payment)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Payment Modal */}
      {viewModalOpen && selectedPayment && (
        <div
          className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50 p-4"
          onClick={() => setViewModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#018790] to-[#016970] text-white px-6 py-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">Payment Details</h2>
              <button
                onClick={() => setViewModalOpen(false)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content - Scrollable */}
            <div className="flex-1 overflow-y-auto scrollbar-hide p-6 space-y-6">
              {/* Payment Type & Amount Card */}
              <div className="bg-gradient-to-br from-[#E6F7F7] to-white rounded-xl p-5 border border-neutral-200">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-neutral-600 uppercase tracking-wide">Payment Type</span>
                  {getTypeBadge(selectedPayment.payment_type)}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-neutral-600 mb-2 uppercase tracking-wide block">
                      Date
                    </label>
                    <p className="text-base font-semibold text-neutral-900">{formatDate(selectedPayment.payment_date)}</p>
                  </div>
                  <div className="text-right">
                    <label className="text-xs font-semibold text-neutral-600 mb-2 uppercase tracking-wide block">
                      Amount
                    </label>
                    <p className={`text-2xl font-bold ${selectedPayment.payment_type === 'in' ? 'text-green-600' : 'text-red-600'}`}>
                      {selectedPayment.payment_type === 'in' ? '+' : '-'}{formatCurrency(selectedPayment.amount)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Party Information */}
              <div className="bg-white rounded-xl p-5 border border-neutral-200">
                <h3 className="text-sm font-semibold text-neutral-900 mb-3 pb-2 border-b border-neutral-200">Party Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Party Name</label>
                    <p className="text-base font-semibold text-neutral-900">{selectedPayment.party_name}</p>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Party Type</label>
                    <span className="inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium bg-blue-100 text-blue-700 border border-blue-200 capitalize">
                      {selectedPayment.party_type}
                    </span>
                  </div>
                </div>
              </div>

              {/* Transaction Details */}
              <div className="bg-white rounded-xl p-5 border border-neutral-200">
                <h3 className="text-sm font-semibold text-neutral-900 mb-3 pb-2 border-b border-neutral-200">Transaction Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Payment Method</label>
                    <div>{getMethodBadge(selectedPayment.payment_method)}</div>
                  </div>
                  {selectedPayment.transaction_id && (
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Transaction ID</label>
                      <p className="text-base text-[#018790] font-medium">{selectedPayment.transaction_id}</p>
                    </div>
                  )}
                  {selectedPayment.bank_name && (
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-gray-500 mb-1">Bank Name</label>
                      <p className="text-base text-gray-900">{selectedPayment.bank_name}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              {selectedPayment.description && (
                <div className="bg-white rounded-xl p-5 border border-neutral-200">
                  <label className="block text-xs font-semibold text-neutral-600 mb-3 uppercase tracking-wide">
                    Description
                  </label>
                  <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-wrap">
                    {selectedPayment.description}
                  </p>
                </div>
              )}

              {/* Meta Information */}
              <div className="bg-neutral-50 rounded-xl p-5 border border-neutral-200">
                <div className="flex items-center gap-4 text-xs text-neutral-600">
                  <div>
                    <span>Created: {formatDate(selectedPayment.created_at)}</span>
                  </div>
                  {selectedPayment.id && (
                    <>
                      <span className="text-neutral-300">•</span>
                      <span>ID: #{selectedPayment.id}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Footer - Fixed */}
            <div className="bg-neutral-50 px-6 py-4 border-t border-neutral-200 flex gap-3 flex-shrink-0">
              <button
                onClick={() => {
                  setViewModalOpen(false);
                  handleEdit(selectedPayment);
                }}
                className="flex-1 px-6 py-3 bg-gradient-to-r from-[#018790] to-[#016970] text-white rounded-lg hover:shadow-lg font-semibold transition-all transform hover:scale-[1.02]"
              >
                Edit Payment
              </button>
              <button
                onClick={() => setViewModalOpen(false)}
                className="flex-1 px-6 py-3 border-2 border-neutral-300 text-neutral-700 rounded-lg hover:bg-neutral-100 font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmOpen && paymentToDelete && (
        <div
          className="fixed inset-0 backdrop-blur-sm bg-black/30 flex items-center justify-center z-50 p-4"
          onClick={() => {
            setDeleteConfirmOpen(false);
            setPaymentToDelete(null);
          }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#018790] text-white px-6 py-4 rounded-t-2xl flex items-center justify-between">
              <h3 className="text-lg font-bold">Delete Payment</h3>
              <button
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  setPaymentToDelete(null);
                }}
                className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-center w-16 h-16 mx-auto bg-red-100 rounded-full mb-4">
                <Trash2 className="w-8 h-8 text-red-600" />
              </div>

              <p className="text-center text-sm text-neutral-700 mb-6">
                Are you sure you want to delete this payment? This action cannot be undone.
              </p>

              <div className="bg-neutral-50 rounded-lg p-4 space-y-2 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-neutral-500">Amount</span>
                  <span className={`text-sm font-bold ${paymentToDelete.payment_type === 'in' ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(paymentToDelete.amount)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-neutral-500">Party</span>
                  <span className="text-sm font-medium text-neutral-900">{paymentToDelete.party_name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-neutral-500">Date</span>
                  <span className="text-sm text-neutral-900">{formatDate(paymentToDelete.payment_date)}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setDeleteConfirmOpen(false);
                    setPaymentToDelete(null);
                  }}
                  className="flex-1 px-4 py-2 border border-neutral-300 text-neutral-700 rounded-lg hover:bg-neutral-50 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="flex-1 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium transition-colors"
                >
                  Delete Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

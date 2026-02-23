'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Search, Eye, Trash2, Receipt, DollarSign, History, Edit2, X } from 'lucide-react';

const CACHE_KEYS = {
  PAYMENTS: 'cached_payments_dashboard',
  CACHE_TIME: 'payments_dashboard_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function PaymentsContent() {
  const router = useRouter();
  const [payments, setPayments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState(null);

  const paymentMethods = [
    { value: 'cash', label: 'Cash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'cheque', label: 'Cheque' },
    { value: 'jazzcash', label: 'JazzCash' },
    { value: 'easypaisa', label: 'EasyPaisa' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'debit_card', label: 'Debit Card' }
  ];

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      // Check cache first
      const cachedData = sessionStorage.getItem(CACHE_KEYS.PAYMENTS);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);
      const now = Date.now();

      if (cachedData && cacheTime && (now - parseInt(cacheTime)) < CACHE_DURATION) {
        setPayments(JSON.parse(cachedData));
      }

      // Fetch fresh data
      const response = await fetch('/api/payments', {
        priority: 'high',
        cache: 'no-store'
      });
      if (response.ok) {
        const data = await response.json();
        const paymentsList = data.payments || [];
        setPayments(paymentsList);

        // Cache the data
        sessionStorage.setItem(CACHE_KEYS.PAYMENTS, JSON.stringify(paymentsList));
        sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, now.toString());
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
    }
  };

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

  const getMethodBadge = (method) => {
    const colors = {
      cash: 'bg-green-100 text-green-700',
      bank_transfer: 'bg-blue-100 text-blue-700',
      cheque: 'bg-purple-100 text-purple-700',
      jazzcash: 'bg-orange-100 text-orange-700',
      easypaisa: 'bg-emerald-100 text-emerald-700',
      credit_card: 'bg-indigo-100 text-indigo-700',
      debit_card: 'bg-cyan-100 text-cyan-700'
    };

    const label = paymentMethods.find(m => m.value === method)?.label || method;

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[method] || 'bg-gray-100 text-gray-700'}`}>
        {label}
      </span>
    );
  };

  // Handler functions
  const handleView = (payment) => {
    setSelectedPayment(payment);
    setViewModalOpen(true);
  };

  const handleEdit = (payment) => {
    router.push(`/payments/payment-in?edit=${payment.id}`);
  };

  const handleDeleteClick = (payment) => {
    setPaymentToDelete(payment);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!paymentToDelete) return;

    try {
      // Optimistic delete - remove from UI immediately
      setPayments(prev => prev.filter(p => p.id !== paymentToDelete.id));
      setDeleteConfirmOpen(false);
      setPaymentToDelete(null);

      // Delete in background
      const response = fetch(`/api/payments/${paymentToDelete.id}`, {
        method: 'DELETE',
        priority: 'high'
      });

      // Refresh in background
      response.then(async (res) => {
        if (!res.ok) {
          console.error('Failed to delete payment');
          // Optionally refresh to restore state
          fetchPayments();
        } else {
          // Refresh to ensure consistency
          fetchPayments();
        }
      }).catch((error) => {
        console.error('Error deleting payment:', error);
        fetchPayments();
      });

    } catch (error) {
      console.error('Error deleting payment:', error);
      fetchPayments();
    }
  };

  // Memoized filtered payments
  const filteredPayments = useMemo(() => {
    return payments.filter(payment => {
      const matchesSearch = !searchTerm ||
        payment.transaction_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.customers?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.customers?.business_name?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesMethod = !filterMethod || payment.payment_method === filterMethod;

      return matchesSearch && matchesMethod;
    });
  }, [payments, searchTerm, filterMethod]);

  // Memoized stats calculations
  const stats = useMemo(() => {
    const totalAmount = filteredPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

    const thisMonthAmount = payments
      .filter(p => {
        const date = new Date(p.payment_date);
        const now = new Date();
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      })
      .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

    return {
      totalAmount,
      thisMonthAmount
    };
  }, [filteredPayments, payments]);

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Payments</h1>
          <p className="text-sm text-neutral-500">Manage customer payments</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => router.push('/payments/history')}
            className="flex items-center gap-2 px-4 py-2 border border-[#018790] text-[#018790] rounded-lg hover:bg-[#E6F7F7] font-medium"
          >
            <History className="w-4 h-4" />
            Payment History
          </button>
          <button
            onClick={() => router.push('/payments/payment-in')}
            className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium"
          >
            <Plus className="w-4 h-4" />
            Payment In
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#E6F7F7] rounded-lg flex items-center justify-center">
              <Receipt className="w-5 h-5 text-[#018790]" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Total Payments</p>
              <p className="text-xl font-bold text-neutral-900">{filteredPayments.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Total Amount</p>
              <p className="text-xl font-bold text-green-600">{formatCurrency(stats.totalAmount)}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">This Month</p>
              <p className="text-xl font-bold text-blue-600">
                {formatCurrency(stats.thisMonthAmount)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-neutral-200 p-4 mb-6">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by transaction ID, customer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent text-sm"
              />
            </div>
          </div>
          <div className="w-48">
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent text-sm"
            >
              <option value="">All Methods</option>
              {paymentMethods.map(method => (
                <option key={method.value} value={method.value}>{method.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        {filteredPayments.length === 0 ? (
          <div className="p-8 text-center text-neutral-500">
            <Receipt className="w-12 h-12 mx-auto mb-3 text-neutral-300" />
            <p>No payments found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-neutral-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase">Customer</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700 uppercase">Method</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase">Transaction ID</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-700 uppercase">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase">Description</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {filteredPayments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-neutral-600">{formatDate(payment.payment_date)}</td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-neutral-900">{payment.customers?.name || '-'}</p>
                        {payment.customers?.business_name && (
                          <p className="text-xs text-neutral-500">{payment.customers.business_name}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">{getMethodBadge(payment.payment_method)}</td>
                    <td className="px-4 py-3 text-sm text-[#018790] font-medium">{payment.transaction_id || '-'}</td>
                    <td className="px-4 py-3 text-sm font-bold text-green-600 text-right">{formatCurrency(payment.amount)}</td>
                    <td className="px-4 py-3 text-sm text-neutral-600 max-w-[200px] truncate">{payment.description || '-'}</td>
                    <td className="px-4 py-3">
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
                          className="p-1.5 text-[#018790] hover:bg-[#E6F7F7] rounded transition-colors"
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
            className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-[#018790] to-[#016970] text-white">
              <h2 className="text-xl font-bold">Payment Details</h2>
              <button
                onClick={() => setViewModalOpen(false)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              {/* Transaction Details */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Date</label>
                  <p className="text-base text-gray-900">{formatDate(selectedPayment.payment_date)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Amount</label>
                  <p className="text-base font-bold text-green-600">
                    {formatCurrency(selectedPayment.amount)}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Customer Name</label>
                  <p className="text-base text-gray-900">{selectedPayment.customers?.name || '-'}</p>
                </div>
                {selectedPayment.customers?.business_name && (
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Business Name</label>
                    <p className="text-base text-gray-900">{selectedPayment.customers.business_name}</p>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Payment Method</label>
                  <div>{getMethodBadge(selectedPayment.payment_method)}</div>
                </div>
                {selectedPayment.transaction_id && (
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Transaction ID</label>
                    <p className="text-base text-[#018790] font-medium">{selectedPayment.transaction_id}</p>
                  </div>
                )}
                {selectedPayment.bank_name && (
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Bank Name</label>
                    <p className="text-base text-gray-900">{selectedPayment.bank_name}</p>
                  </div>
                )}
              </div>

              {/* Description */}
              {selectedPayment.description && (
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Description</label>
                  <p className="text-base text-gray-900">{selectedPayment.description}</p>
                </div>
              )}

              {/* Additional Info */}
              <div className="pt-4 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Created:</span>
                    <span className="ml-2 text-gray-900">{formatDate(selectedPayment.created_at)}</span>
                  </div>
                  {selectedPayment.id && (
                    <div>
                      <span className="text-gray-500">ID:</span>
                      <span className="ml-2 text-gray-900">#{selectedPayment.id}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-6 border-t border-gray-200">
              <button
                onClick={() => {
                  setViewModalOpen(false);
                  handleEdit(selectedPayment);
                }}
                className="flex-1 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] font-medium"
              >
                Edit Payment
              </button>
              <button
                onClick={() => setViewModalOpen(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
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
            className="bg-white rounded-lg shadow-xl max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-lg font-bold text-center text-gray-900 mb-2">Delete Payment</h3>
              <p className="text-sm text-center text-gray-600 mb-6">
                Are you sure you want to delete this payment of{' '}
                <span className="font-bold text-gray-900">{formatCurrency(paymentToDelete.amount)}</span>
                {' '}from{' '}
                <span className="font-bold text-gray-900">{paymentToDelete.customers?.name || 'customer'}</span>?
                <br />
                <span className="text-red-600 font-medium">This action cannot be undone.</span>
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setDeleteConfirmOpen(false);
                    setPaymentToDelete(null);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteConfirm}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

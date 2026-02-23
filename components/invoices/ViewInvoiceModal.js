'use client';

import { useState, useEffect } from 'react';
import { X, Download, Edit, DollarSign, FileText, Calendar, User } from 'lucide-react';

export default function ViewInvoiceModal({ invoice, onClose, onEdit, onRecordPayment }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPayments();
  }, [invoice.id]);

  const fetchPayments = async () => {
    try {
      const response = await fetch(`/api/invoices/${invoice.id}/payments`);
      if (response.ok) {
        const data = await response.json();
        setPayments(data.payments || []);
      }
    } catch (error) {
      console.error('Failed to fetch payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      paid: { bg: 'bg-green-100', text: 'text-green-800', label: 'Paid' },
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Pending' },
      partial: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Partial' },
      cancelled: { bg: 'bg-red-100', text: 'text-red-800', label: 'Cancelled' }
    };

    const config = statusConfig[status] || statusConfig.pending;
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  return (
    <>
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div
        className="fixed inset-0 backdrop-blur-sm bg-white/30 flex items-end justify-end z-50"
        onClick={onClose}
      >
        <div
          className="bg-white w-full max-w-3xl h-full overflow-y-auto shadow-2xl scrollbar-hide"
          onClick={(e) => e.stopPropagation()}
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* Header */}
          <div className="sticky top-0 bg-[#018790] text-white px-6 py-4 flex justify-between items-center z-10">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5" />
              <div>
                <h2 className="text-xl font-semibold">Invoice Details</h2>
                <p className="text-sm opacity-90">{invoice.invoice_number}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Status Badge & Total Amount */}
            <div className="mb-6 flex items-center justify-between bg-gradient-to-r from-[#E6F7F7] to-white p-5 rounded-xl border border-[#018790]/20">
              <div>
                <p className="text-sm text-gray-600 mb-1">Final Amount</p>
                <h3 className="text-3xl font-bold text-[#018790]">
                  {formatCurrency(invoice.final_amount)}
                </h3>
              </div>
              {getStatusBadge(invoice.status)}
            </div>

            {/* Amount Breakdown Cards */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Amount Breakdown</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <p className="text-xs text-gray-600 mb-1">Subtotal</p>
                  <p className="text-lg font-bold text-gray-900">{formatCurrency(invoice.total_amount)}</p>
                </div>
                <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                  <p className="text-xs text-gray-600 mb-1">Discount</p>
                  <p className="text-lg font-bold text-red-600">- {formatCurrency(invoice.discount)}</p>
                </div>
              </div>
            </div>

            {/* Payment Status Cards */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Payment Status</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-200">
                  <p className="text-xs text-gray-600 mb-1">Paid Amount</p>
                  <p className="text-xl font-bold text-emerald-600">{formatCurrency(invoice.paid_amount)}</p>
                </div>
                <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                  <p className="text-xs text-gray-600 mb-1">Remaining</p>
                  <p className="text-xl font-bold text-orange-600">{formatCurrency(invoice.remaining_amount)}</p>
                </div>
              </div>
            </div>

            {/* Client Information */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3 border-b pb-2 flex items-center gap-2">
                <User className="w-4 h-4" />
                Customer Information
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Customer Name
                  </label>
                  <p className="text-sm font-medium text-gray-900">
                    {invoice.customer_name || '-'}
                  </p>
                </div>
                {invoice.project && (
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      Project
                    </label>
                    <p className="text-sm font-medium text-gray-900">
                      {invoice.project.name || '-'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Invoice Dates */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3 border-b pb-2 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Invoice Dates
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Issue Date
                  </label>
                  <p className="text-sm font-medium text-gray-900">
                    {formatDate(invoice.issue_date)}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Due Date
                  </label>
                  <p className="text-sm font-medium text-gray-900">
                    {formatDate(invoice.due_date)}
                  </p>
                </div>
              </div>
            </div>

            {/* Payment History */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3 border-b pb-2 flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                Payment History
              </h4>
              {loading ? (
                <p className="text-gray-500 text-center py-4">Loading payments...</p>
              ) : payments.length === 0 ? (
                <div className="text-center py-6 bg-gray-50 rounded-lg border">
                  <DollarSign className="w-10 h-10 mx-auto text-gray-300 mb-2" />
                  <p className="text-sm text-gray-500">No payments recorded yet</p>
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gradient-to-r from-[#018790] to-[#016970] text-white">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium">Date</th>
                        <th className="px-4 py-3 text-left font-medium">Method</th>
                        <th className="px-4 py-3 text-right font-medium">Amount</th>
                        <th className="px-4 py-3 text-center font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {payments.map((payment) => (
                        <tr key={payment.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-gray-700">{formatDate(payment.payment_date)}</td>
                          <td className="px-4 py-3 text-gray-700 capitalize">
                            {payment.payment_method.replace('_', ' ')}
                            {payment.transaction_id && (
                              <span className="block text-xs text-gray-500">Ref: {payment.transaction_id}</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold text-gray-900">
                            {formatCurrency(payment.amount)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {getStatusBadge(payment.status)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Notes & Footer */}
            {(invoice.notes || invoice.footer_text) && (
              <div className="mb-6">
                <h4 className="text-sm font-semibold text-gray-700 mb-3 border-b pb-2">Additional Information</h4>
                <div className="space-y-4">
                  {invoice.notes && (
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Notes</label>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-lg border">
                        {invoice.notes}
                      </p>
                    </div>
                  )}
                  {invoice.footer_text && (
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">Footer Text</label>
                      <p className="text-sm text-gray-700 bg-gray-50 p-4 rounded-lg border">
                        {invoice.footer_text}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Record Information */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3 border-b pb-2">Record Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Created At
                  </label>
                  <p className="text-sm text-gray-700">
                    {new Date(invoice.created_at).toLocaleString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Last Updated
                  </label>
                  <p className="text-sm text-gray-700">
                    {new Date(invoice.updated_at).toLocaleString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap justify-end gap-3 pt-4 border-t">
              <button
                onClick={onClose}
                className="px-6 py-2.5 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors font-medium"
              >
                Close
              </button>
              {invoice.status !== 'paid' && (
                <>
                  <button
                    onClick={onEdit}
                    className="flex items-center gap-2 px-6 py-2.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={onRecordPayment}
                    className="flex items-center gap-2 px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                  >
                    <DollarSign className="w-4 h-4" />
                    Record Payment
                  </button>
                </>
              )}
              <button
                onClick={() => window.open(`/api/invoices/${invoice.id}/pdf`, '_blank')}
                className="flex items-center gap-2 px-6 py-2.5 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors font-medium"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

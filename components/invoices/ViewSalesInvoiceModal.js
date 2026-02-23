'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Printer } from 'lucide-react';
import { useReactToPrint } from 'react-to-print';

export default function ViewSalesInvoiceModal({ isOpen, onClose, invoiceId }) {
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const printRef = useRef();

  useEffect(() => {
    if (isOpen && invoiceId) {
      fetchInvoice();
    }
  }, [isOpen, invoiceId]);

  const fetchInvoice = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/invoices/sales/${invoiceId}`);
      if (response.ok) {
        const data = await response.json();
        setInvoice(data.invoice);
      }
    } catch (error) {
      console.error('Error fetching invoice:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
  });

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-sm bg-white/30 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="bg-gradient-to-r from-[#018790] to-[#01a0aa] px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Sales Invoice</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-2 text-sm font-medium text-[#018790] bg-white rounded-lg hover:bg-gray-100 flex items-center gap-2 transition-colors"
            >
              <Printer className="w-4 h-4" /> Print
            </button>
            <button onClick={onClose} className="text-white hover:text-gray-200 transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#018790]"></div>
            </div>
          ) : invoice ? (
            <div ref={printRef} className="p-8">
              {/* Invoice Header */}
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-[#018790] mb-2">SALES INVOICE</h1>
                <div className="text-sm text-gray-600">
                  Invoice No: <span className="font-medium text-gray-900">{invoice.invoice_number}</span>
                </div>
              </div>

              {/* Company & Customer Info */}
              <div className="grid grid-cols-2 gap-8 mb-8">
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">BILL TO:</h3>
                  <div className="text-sm">
                    <div className="font-medium text-gray-900">{invoice.customer?.business_name || invoice.customer?.name}</div>
                    {invoice.customer?.email && <div className="text-gray-600">{invoice.customer.email}</div>}
                    {invoice.customer?.phone && <div className="text-gray-600">{invoice.customer.phone}</div>}
                    {invoice.customer?.address && <div className="text-gray-600 mt-1">{invoice.customer.address}</div>}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm space-y-1">
                    <div>
                      <span className="text-gray-600">Issue Date:</span>{' '}
                      <span className="font-medium text-gray-900">{formatDate(invoice.issue_date)}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Due Date:</span>{' '}
                      <span className="font-medium text-gray-900">{formatDate(invoice.due_date)}</span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <span className="text-gray-600">Payment Status:</span>{' '}
                      <span className={`font-medium ${
                        invoice.payment_status === 'paid' ? 'text-green-600' :
                        invoice.payment_status === 'partial' ? 'text-yellow-600' :
                        'text-red-600'
                      }`}>
                        {invoice.payment_status?.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Invoice Items */}
              <div className="mb-8">
                <table className="w-full border border-gray-300">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 border-b border-gray-300">Description</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 border-b border-gray-300">Quantity</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 border-b border-gray-300">Unit Price</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 border-b border-gray-300">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items && invoice.items.length > 0 ? (
                      invoice.items.map((item, index) => (
                        <tr key={index} className="border-b border-gray-200">
                          <td className="px-4 py-3 text-sm text-gray-900">{item.description}</td>
                          <td className="px-4 py-3 text-sm text-gray-900 text-right">{item.quantity}</td>
                          <td className="px-4 py-3 text-sm text-gray-900 text-right">{formatCurrency(item.unit_price)}</td>
                          <td className="px-4 py-3 text-sm text-gray-900 text-right font-medium">{formatCurrency(item.amount)}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="px-4 py-8 text-center text-sm text-gray-500">No items</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="flex justify-end mb-8">
                <div className="w-64 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium text-gray-900">{formatCurrency(invoice.subtotal)}</span>
                  </div>
                  {invoice.tax_percentage > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Tax ({invoice.tax_percentage}%):</span>
                      <span className="font-medium text-gray-900">{formatCurrency(invoice.tax_amount)}</span>
                    </div>
                  )}
                  {invoice.discount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Discount:</span>
                      <span className="font-medium text-gray-900">-{formatCurrency(invoice.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-bold border-t border-gray-300 pt-2">
                    <span className="text-gray-900">Total Amount:</span>
                    <span className="text-[#018790]">{formatCurrency(invoice.total_amount)}</span>
                  </div>
                  {invoice.payment_status !== 'paid' && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Paid Amount:</span>
                        <span className="font-medium text-green-600">{formatCurrency(invoice.paid_amount)}</span>
                      </div>
                      <div className="flex justify-between text-sm font-bold">
                        <span className="text-gray-900">Pending Amount:</span>
                        <span className="text-red-600">{formatCurrency(invoice.pending_amount)}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Notes & Terms */}
              {(invoice.notes || invoice.terms_conditions) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-gray-200 pt-6">
                  {invoice.notes && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Notes:</h4>
                      <p className="text-sm text-gray-600">{invoice.notes}</p>
                    </div>
                  )}
                  {invoice.terms_conditions && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Terms & Conditions:</h4>
                      <p className="text-sm text-gray-600">{invoice.terms_conditions}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Footer */}
              <div className="mt-8 pt-6 border-t border-gray-200 text-center text-sm text-gray-500">
                Thank you for your business!
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">Invoice not found</div>
          )}
        </div>
      </div>
    </div>
  );
}

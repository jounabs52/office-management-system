'use client';

import { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';

export default function DeleteSalesInvoiceModal({ isOpen, onClose, invoice, onSuccess }) {
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);

    try {
      const response = await fetch(`/api/invoices/sales/${invoice.id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        onSuccess();
        onClose();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to delete invoice');
      }
    } catch (error) {
      console.error('Error deleting invoice:', error);
      alert('Failed to delete invoice');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !invoice) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md">
        <div className="p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Delete Invoice</h2>
              <p className="text-sm text-gray-600 mt-1">
                This action cannot be undone
              </p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-700">
              Are you sure you want to delete invoice{' '}
              <span className="font-semibold text-gray-900">{invoice.invoice_number}</span>
              {invoice.customer && (
                <> for <span className="font-semibold text-gray-900">
                  {invoice.customer.business_name || invoice.customer.name}
                </span></>
              )}?
            </p>
            {invoice.total_amount && (
              <p className="text-sm text-gray-600 mt-2">
                Total Amount: <span className="font-semibold">PKR {parseFloat(invoice.total_amount).toLocaleString()}</span>
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              {loading ? 'Deleting...' : 'Delete Invoice'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

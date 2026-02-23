'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

export default function AddInvoiceModal({ onClose, onSuccess, initialInvoiceNumber = '', isAutoGenerate = false }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [projects, setProjects] = useState([]);

  // Use pre-fetched invoice number instantly - no loading needed
  const [formData, setFormData] = useState({
    invoice_number: initialInvoiceNumber,
    customer_name: '',
    project_id: '',
    total_amount: 0,
    discount: 0,
    issue_date: new Date().toISOString().split('T')[0],
    due_date: '',
    notes: '',
    footer_text: 'Thank you for your business!'
  });

  // Invoice number is read-only if auto-generated
  const isInvoiceNumberReadOnly = isAutoGenerate && initialInvoiceNumber;

  // Update invoice number when prop changes (in case it was fetched after mount)
  useEffect(() => {
    if (initialInvoiceNumber && !formData.invoice_number) {
      setFormData(prev => ({
        ...prev,
        invoice_number: initialInvoiceNumber
      }));
    }
  }, [initialInvoiceNumber]);

  // Fetch projects on mount
  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await fetch('/api/projects');
      if (response.ok) {
        const data = await response.json();
        setProjects(data.projects || []);
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    }
  };

  // Calculate final amount (without tax)
  const calculateFinalAmount = () => {
    const total = parseFloat(formData.total_amount) || 0;
    const discount = parseFloat(formData.discount) || 0;
    return (total - discount).toFixed(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const finalAmount = calculateFinalAmount();

      const response = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          tax_amount: 0,
          final_amount: finalAmount,
          paid_amount: 0,
          remaining_amount: finalAmount,
          status: 'pending'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create invoice');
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

  // Auto-fill from project - fetch product price from projects table
  const handleProjectChange = (e) => {
    const projectId = e.target.value;
    setFormData(prev => ({ ...prev, project_id: projectId }));

    if (projectId) {
      const project = projects.find(p => p.id === parseInt(projectId));
      if (project) {
        // Use the project's pricing - lifetime_price, yearly_price, or monthly_price
        const productPrice = parseFloat(project.lifetime_price) || parseFloat(project.yearly_price) || parseFloat(project.monthly_price) || parseFloat(project.final_price) || 0;
        setFormData(prev => ({
          ...prev,
          customer_name: project.customer_name || prev.customer_name,
          total_amount: productPrice
        }));
      }
    }
  };

  const projectOptions = projects.map(p => ({ value: p.id.toString(), label: p.name }));

  return (
    <>
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div className="fixed inset-0 backdrop-blur-sm bg-white/30 flex items-end justify-end z-50" onClick={onClose}>
        <div
          className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col"
          onClick={e => e.stopPropagation()}
        >
          {/* Header - Fixed */}
          <div className="sticky top-0 bg-[#018790] text-white px-6 py-4 flex justify-between items-center z-10 flex-shrink-0">
            <h2 className="text-xl font-semibold">Create New Invoice</h2>
            <button onClick={onClose} className="text-white hover:text-gray-200">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form - Scrollable */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <div className="p-6">
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Invoice Information */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 border-b pb-2">Invoice Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Invoice Number <span className="text-red-500">*</span>
                    {isInvoiceNumberReadOnly && <span className="text-xs text-gray-500 ml-2">(Auto-generated)</span>}
                  </label>
                  <input
                    type="text"
                    name="invoice_number"
                    value={formData.invoice_number}
                    onChange={handleChange}
                    readOnly={isInvoiceNumberReadOnly}
                    required
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent ${isInvoiceNumberReadOnly ? 'bg-gray-50' : ''}`}
                    placeholder="Enter invoice number"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Project (Optional)
                  </label>
                  <SearchableSelect
                    name="project_id"
                    value={formData.project_id}
                    onChange={handleProjectChange}
                    options={[{ value: '', label: 'Select Project' }, ...projectOptions]}
                    placeholder="Select Project"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Customer Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="customer_name"
                    value={formData.customer_name}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Enter customer name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Issue Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="issue_date"
                    value={formData.issue_date}
                    onChange={handleChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    name="due_date"
                    value={formData.due_date}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Amount Details */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 border-b pb-2">Amount Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Total Amount (PKR) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="total_amount"
                    value={formData.total_amount}
                    onChange={handleChange}
                    required
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Discount (PKR)
                  </label>
                  <input
                    type="number"
                    name="discount"
                    value={formData.discount}
                    onChange={handleChange}
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>

            {/* Amount Summary */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg border">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Amount Summary</h3>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium">PKR {parseFloat(formData.total_amount || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Discount:</span>
                  <span className="font-medium text-red-600">- PKR {parseFloat(formData.discount || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-gray-300">
                  <span className="font-semibold text-[#018790]">Final Amount:</span>
                  <span className="font-bold text-[#018790]">PKR {parseFloat(calculateFinalAmount()).toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Additional Information */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 border-b pb-2">Additional Information</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                    placeholder="Additional notes or terms..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Footer Text</label>
                  <input
                    type="text"
                    name="footer_text"
                    value={formData.footer_text}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                    placeholder="Thank you for your business!"
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-6 border-t">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium"
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 bg-[#018790] text-white rounded-lg hover:bg-[#016970] disabled:opacity-50 font-medium"
              >
                {loading ? 'Creating...' : 'Create Invoice'}
              </button>
            </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

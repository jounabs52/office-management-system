'use client';

import { useState, useEffect, useMemo } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

export default function EditSalesInvoiceModal({ isOpen, onClose, invoiceId, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [formData, setFormData] = useState({
    customer_id: '',
    issue_date: '',
    due_date: '',
    tax_percentage: 0,
    discount: 0,
    notes: '',
    terms_conditions: ''
  });

  const [items, setItems] = useState([]);

  // Memoized options for dropdowns
  const customerOptions = useMemo(() => [
    { value: '', label: 'Select Customer' },
    ...customers.map(customer => ({
      value: customer.id.toString(),
      label: customer.business_name || customer.name
    }))
  ], [customers]);

  const productOptions = useMemo(() => [
    { value: '', label: 'Select Product' },
    ...products.map(product => ({
      value: product.id.toString(),
      label: product.name
    }))
  ], [products]);

  useEffect(() => {
    if (isOpen && invoiceId) {
      fetchData();
    }
  }, [isOpen, invoiceId]);

  // Parallel data loading for faster performance
  const fetchData = async () => {
    setFetchLoading(true);
    try {
      const [customersRes, productsRes, invoiceRes] = await Promise.all([
        fetch('/api/customers'),
        fetch('/api/products'),
        fetch(`/api/invoices/sales/${invoiceId}`)
      ]);

      if (customersRes.ok) {
        const data = await customersRes.json();
        setCustomers(data.customers || []);
      }

      if (productsRes.ok) {
        const data = await productsRes.json();
        setProducts(data.products || []);
      }

      if (invoiceRes.ok) {
        const data = await invoiceRes.json();
        const invoice = data.invoice;

        setFormData({
          customer_id: invoice.customer_id,
          issue_date: invoice.issue_date,
          due_date: invoice.due_date,
          tax_percentage: invoice.tax_percentage || 0,
          discount: invoice.discount || 0,
          notes: invoice.notes || '',
          terms_conditions: invoice.terms_conditions || ''
        });

        setItems(invoice.items || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setFetchLoading(false);
    }
  };

  const handleAddItem = () => {
    setItems([...items, {
      item_type: 'product',
      item_id: null,
      description: '',
      quantity: 1,
      unit_price: 0,
      amount: 0
    }]);
  };

  const handleRemoveItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...items];
    updatedItems[index][field] = value;

    if (field === 'quantity' || field === 'unit_price') {
      const quantity = parseFloat(updatedItems[index].quantity) || 0;
      const unit_price = parseFloat(updatedItems[index].unit_price) || 0;
      updatedItems[index].amount = quantity * unit_price;
    }

    if (field === 'item_id' && value) {
      const product = products.find(p => p.id === parseInt(value));
      if (product) {
        updatedItems[index].description = product.name;
        updatedItems[index].unit_price = product.selling_price || 0;
        updatedItems[index].amount = updatedItems[index].quantity * (product.selling_price || 0);
      }
    }

    setItems(updatedItems);
  };

  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const tax_amount = (subtotal * (parseFloat(formData.tax_percentage) || 0)) / 100;
    const discount = parseFloat(formData.discount) || 0;
    const total_amount = subtotal + tax_amount - discount;

    return { subtotal, tax_amount, total_amount };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { subtotal, tax_amount, total_amount } = calculateTotals();

      const payload = {
        ...formData,
        items,
        subtotal,
        tax_amount,
        total_amount
      };

      const response = await fetch(`/api/invoices/sales/${invoiceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        onSuccess();
        onClose();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to update invoice');
      }
    } catch (error) {
      console.error('Error updating invoice:', error);
      alert('Failed to update invoice');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const { subtotal, tax_amount, total_amount } = calculateTotals();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      <div className="bg-transparent w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Header - Fixed */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-lg shadow-sm flex-shrink-0">
          <h2 className="text-xl font-bold text-gray-900">Edit Sales Invoice</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form Content - Scrollable with hidden scrollbar */}
        <div className="bg-white flex-1 overflow-y-auto scrollbar-hide rounded-b-lg shadow-sm">
          {fetchLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#018790]"></div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* Customer and Dates */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Customer <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    options={customerOptions}
                    value={formData.customer_id?.toString() || ''}
                    onChange={(e) => setFormData({ ...formData, customer_id: parseInt(e.target.value) })}
                    placeholder="Select Customer"
                    required={true}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Issue Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.issue_date}
                    onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Due Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.due_date}
                    onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790]"
                  />
                </div>
              </div>

              {/* Invoice Items */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-700">Invoice Items</label>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="flex items-center gap-1 text-sm text-[#018790] hover:text-[#016369] font-medium transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add Item
                  </button>
                </div>

                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-700">Product/Description</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-gray-700">Qty</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-gray-700">Price</th>
                        <th className="px-3 py-2 text-right text-xs font-medium text-gray-700">Amount</th>
                        <th className="px-3 py-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {items.map((item, index) => (
                        <tr key={index}>
                          <td className="px-3 py-2">
                            <div className="mb-1">
                              <SearchableSelect
                                options={productOptions}
                                value={item.item_id?.toString() || ''}
                                onChange={(e) => handleItemChange(index, 'item_id', e.target.value)}
                                placeholder="Select Product"
                              />
                            </div>
                            <input
                              type="text"
                              placeholder="Description"
                              value={item.description}
                              onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-[#018790]"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.quantity}
                              onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                              className="w-20 px-2 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-[#018790]"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.unit_price}
                              onChange={(e) => handleItemChange(index, 'unit_price', e.target.value)}
                              className="w-24 px-2 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-[#018790]"
                            />
                          </td>
                          <td className="px-3 py-2 text-right text-sm font-medium">
                            PKR {parseFloat(item.amount || 0).toFixed(2)}
                          </td>
                          <td className="px-3 py-2">
                            {items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveItem(index)}
                                className="text-red-500 hover:text-red-700 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Calculations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] resize-none"
                      placeholder="Additional notes..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Terms & Conditions</label>
                    <textarea
                      value={formData.terms_conditions}
                      onChange={(e) => setFormData({ ...formData, terms_conditions: e.target.value })}
                      rows="3"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] resize-none"
                    />
                  </div>
                </div>

                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 space-y-3 border border-gray-200">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium text-gray-900">PKR {subtotal.toFixed(2)}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-gray-600">Tax:</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={formData.tax_percentage}
                        onChange={(e) => setFormData({ ...formData, tax_percentage: e.target.value })}
                        className="w-20 px-2 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-[#018790]"
                      />
                      <span className="text-sm">%</span>
                      <span className="text-sm font-medium w-32 text-right text-gray-900">PKR {tax_amount.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-gray-600">Discount:</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.discount}
                        onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                        className="w-32 px-2 py-1 border border-gray-300 rounded text-sm text-right focus:outline-none focus:ring-1 focus:ring-[#018790]"
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div className="border-t border-gray-300 pt-3 flex justify-between text-lg font-bold">
                    <span className="text-gray-900">Total Amount:</span>
                    <span className="text-[#018790]">PKR {total_amount.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#018790] rounded-lg hover:bg-[#016369] disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Updating...' : 'Update Invoice'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

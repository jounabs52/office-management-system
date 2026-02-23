'use client';

import { useState, useEffect, useMemo } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

export default function AddSalesInvoiceModal({ isOpen, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    customer_id: '',
    issue_date: new Date().toISOString().split('T')[0],
    due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    tax_percentage: 0,
    discount: 0,
    notes: '',
    terms_conditions: 'Payment due within 30 days'
  });

  const [items, setItems] = useState([
    { item_type: 'product', item_id: null, description: '', quantity: 1, unit_price: 0, amount: 0 }
  ]);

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
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  // Parallel data loading for faster performance
  const fetchData = async () => {
    setDataLoading(true);
    try {
      const [customersRes, productsRes] = await Promise.all([
        fetch('/api/customers'),
        fetch('/api/products')
      ]);

      if (customersRes.ok) {
        const data = await customersRes.json();
        setCustomers(data.customers || []);
      }

      if (productsRes.ok) {
        const data = await productsRes.json();
        setProducts(data.products || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setDataLoading(false);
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

    // Handle value based on field type
    if (field === 'item_id') {
      updatedItems[index][field] = value;
      // If product is selected, populate description and price
      if (value) {
        const product = products.find(p => p.id === parseInt(value));
        if (product) {
          updatedItems[index].description = product.name;
          updatedItems[index].unit_price = product.selling_price || 0;
          updatedItems[index].amount = updatedItems[index].quantity * (product.selling_price || 0);
        }
      }
    } else {
      updatedItems[index][field] = value;

      // Calculate amount
      if (field === 'quantity' || field === 'unit_price') {
        const quantity = parseFloat(updatedItems[index].quantity) || 0;
        const unit_price = parseFloat(updatedItems[index].unit_price) || 0;
        updatedItems[index].amount = quantity * unit_price;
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

  const validateForm = () => {
    if (!formData.customer_id) {
      setError('Please select a customer');
      return false;
    }
    if (!formData.issue_date) {
      setError('Please select an issue date');
      return false;
    }
    if (!formData.due_date) {
      setError('Please select a due date');
      return false;
    }
    if (items.length === 0) {
      setError('Please add at least one item');
      return false;
    }
    // Check if all items have description
    const emptyItem = items.find(item => !item.description || !item.description.trim());
    if (emptyItem) {
      setError('All items must have a description');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const { subtotal, tax_amount, total_amount } = calculateTotals();

      const payload = {
        customer_id: parseInt(formData.customer_id),
        issue_date: formData.issue_date,
        due_date: formData.due_date,
        tax_percentage: parseFloat(formData.tax_percentage) || 0,
        discount: parseFloat(formData.discount) || 0,
        notes: formData.notes || null,
        terms_conditions: formData.terms_conditions || null,
        items: items.map(item => ({
          item_type: item.item_type || 'product',
          item_id: item.item_id ? parseInt(item.item_id) : null,
          description: item.description,
          quantity: parseFloat(item.quantity) || 1,
          unit_price: parseFloat(item.unit_price) || 0,
          amount: parseFloat(item.amount) || 0
        })),
        subtotal,
        tax_amount,
        total_amount
      };

      const response = await fetch('/api/invoices/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create invoice');
      }

      // Reset form
      setFormData({
        customer_id: '',
        issue_date: new Date().toISOString().split('T')[0],
        due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        tax_percentage: 0,
        discount: 0,
        notes: '',
        terms_conditions: 'Payment due within 30 days'
      });
      setItems([{ item_type: 'product', item_id: null, description: '', quantity: 1, unit_price: 0, amount: 0 }]);
      setError('');

      // Close and notify success
      onClose();
      onSuccess();
    } catch (err) {
      console.error('Error creating invoice:', err);
      setError(err.message || 'Failed to create invoice');
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      customer_id: '',
      issue_date: new Date().toISOString().split('T')[0],
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      tax_percentage: 0,
      discount: 0,
      notes: '',
      terms_conditions: 'Payment due within 30 days'
    });
    setItems([{ item_type: 'product', item_id: null, description: '', quantity: 1, unit_price: 0, amount: 0 }]);
    setError('');
    onClose();
  };

  if (!isOpen) return null;

  const { subtotal, tax_amount, total_amount } = calculateTotals();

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
        className="fixed inset-0 backdrop-blur-sm bg-white/30 flex items-end justify-end z-50"
        onClick={handleClose}
      >
        <div
          className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header - Fixed */}
          <div className="sticky top-0 bg-[#018790] text-white px-6 py-4 flex justify-between items-center z-10 flex-shrink-0">
            <h2 className="text-xl font-semibold">Create Sales Invoice</h2>
            <button
              onClick={handleClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form - Scrollable */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', overflowX: 'visible' }}>
            <div className="p-6" style={{ overflowX: 'visible' }}>
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {dataLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#018790]"></div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Customer and Dates */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Customer <span className="text-red-500">*</span>
                      </label>
                      <SearchableSelect
                        name="customer_id"
                        options={customerOptions}
                        value={formData.customer_id}
                        onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Invoice Items */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="block text-sm font-medium text-gray-700">
                        Invoice Items <span className="text-red-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleAddItem}
                        className="flex items-center gap-1 text-sm text-[#018790] hover:text-[#016369] font-medium transition-colors"
                      >
                        <Plus className="w-4 h-4" /> Add Item
                      </button>
                    </div>

                    <div className="border border-gray-200 rounded-lg overflow-visible">
                      <div className="overflow-x-auto">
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
                                  <div className="mb-2 relative" style={{ zIndex: items.length - index + 10 }}>
                                    <SearchableSelect
                                      options={productOptions}
                                      value={item.item_id?.toString() || ''}
                                      onChange={(e) => handleItemChange(index, 'item_id', e.target.value)}
                                      placeholder="Select Product"
                                    />
                                  </div>
                                <input
                                  type="text"
                                  placeholder="Description *"
                                  required
                                  value={item.description}
                                  onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                                  className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  required
                                  value={item.quantity}
                                  onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                                  className="w-20 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-right focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                                />
                              </td>
                              <td className="px-3 py-2">
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  required
                                  value={item.unit_price}
                                  onChange={(e) => handleItemChange(index, 'unit_price', e.target.value)}
                                  className="w-24 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-right focus:ring-2 focus:ring-[#018790] focus:border-transparent"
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
                                    title="Remove item"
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
                  </div>

                  {/* Calculations */}
                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 space-y-3 border border-gray-200">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal:</span>
                      <span className="font-medium text-gray-900">PKR {subtotal.toFixed(2)}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-gray-600">Tax (%):</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={formData.tax_percentage}
                          onChange={(e) => setFormData({ ...formData, tax_percentage: e.target.value })}
                          className="w-20 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-right focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                        />
                        <span className="text-sm font-medium text-gray-900">= PKR {tax_amount.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-gray-600">Discount:</span>
                      <div>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={formData.discount}
                          onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                          className="w-32 px-2 py-1.5 border border-gray-300 rounded-lg text-sm text-right focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                          placeholder="0.00"
                        />
                      </div>
                    </div>

                    <div className="border-t border-gray-300 pt-3 flex justify-between text-lg font-bold">
                      <span className="text-gray-900">Total Amount:</span>
                      <span className="text-[#018790]">PKR {total_amount.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Notes and Terms */}
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                      <textarea
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        rows="2"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                        placeholder="Additional notes..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Terms & Conditions</label>
                      <textarea
                        value={formData.terms_conditions}
                        onChange={(e) => setFormData({ ...formData, terms_conditions: e.target.value })}
                        rows="2"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent resize-none"
                        placeholder="Terms and conditions..."
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-3 mt-6 pt-6 border-t">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="px-6 py-2.5 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors font-medium"
                      disabled={loading}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors disabled:opacity-50 font-medium"
                      disabled={loading}
                    >
                      {loading ? 'Creating...' : 'Create Invoice'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </>
  );
}

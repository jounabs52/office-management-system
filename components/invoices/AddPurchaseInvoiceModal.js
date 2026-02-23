'use client';

import { useState, useEffect, useMemo } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

export default function AddPurchaseInvoiceModal({ isOpen, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    supplier_id: '',
    invoice_date: new Date().toISOString().split('T')[0],
    vendor_name: '',
    vendor_email: '',
    vendor_phone: '',
    tax_percentage: 0,
    payment_method: 'Cash',
    payment_status: 'paid',
    notes: ''
  });

  const [items, setItems] = useState([
    { item_type: 'expense', item_id: null, description: '', quantity: 1, unit_price: 0, amount: 0 }
  ]);

  // Memoized options for dropdown
  const supplierOptions = useMemo(() => [
    { value: '', label: 'Select Supplier (Optional)' },
    ...suppliers.map(supplier => ({
      value: supplier.id.toString(),
      label: supplier.business_name || supplier.name
    }))
  ], [suppliers]);

  const paymentMethodOptions = useMemo(() => [
    { value: 'Cash', label: 'Cash' },
    { value: 'Bank Transfer', label: 'Bank Transfer' },
    { value: 'EasyPaisa', label: 'EasyPaisa' },
    { value: 'JazzCash', label: 'JazzCash' },
    { value: 'Card', label: 'Card' }
  ], []);

  const paymentStatusOptions = useMemo(() => [
    { value: 'paid', label: 'Paid' },
    { value: 'unpaid', label: 'Unpaid' },
    { value: 'partial', label: 'Partial' }
  ], []);

  useEffect(() => {
    if (isOpen) {
      fetchSuppliers();
    }
  }, [isOpen]);

  const fetchSuppliers = async () => {
    setDataLoading(true);
    try {
      const response = await fetch('/api/suppliers');
      if (response.ok) {
        const data = await response.json();
        setSuppliers(data.suppliers || []);
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error);
    } finally {
      setDataLoading(false);
    }
  };

  const handleSupplierChange = (supplierId) => {
    const supplier = suppliers.find(s => s.id === parseInt(supplierId));
    if (supplier) {
      setFormData({
        ...formData,
        supplier_id: supplierId,
        vendor_name: supplier.name || supplier.business_name,
        vendor_email: supplier.email || '',
        vendor_phone: supplier.phone || ''
      });
    } else {
      setFormData({
        ...formData,
        supplier_id: supplierId
      });
    }
  };

  const handleAddItem = () => {
    setItems([...items, {
      item_type: 'expense',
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

    setItems(updatedItems);
  };

  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    const tax_amount = (subtotal * (parseFloat(formData.tax_percentage) || 0)) / 100;
    const total_amount = subtotal + tax_amount;

    return { subtotal, tax_amount, total_amount };
  };

  const validateForm = () => {
    if (!formData.vendor_name || !formData.vendor_name.trim()) {
      setError('Vendor name is required');
      return false;
    }
    if (!formData.invoice_date) {
      setError('Invoice date is required');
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
        supplier_id: formData.supplier_id ? parseInt(formData.supplier_id) : null,
        invoice_date: formData.invoice_date,
        vendor_name: formData.vendor_name,
        vendor_email: formData.vendor_email || null,
        vendor_phone: formData.vendor_phone || null,
        tax_percentage: parseFloat(formData.tax_percentage) || 0,
        payment_method: formData.payment_method,
        payment_status: formData.payment_status,
        notes: formData.notes || null,
        items: items.map(item => ({
          item_type: item.item_type || 'expense',
          item_id: item.item_id ? parseInt(item.item_id) : null,
          description: item.description,
          quantity: parseFloat(item.quantity) || 1,
          unit_price: parseFloat(item.unit_price) || 0,
          amount: parseFloat(item.amount) || 0
        })),
        subtotal,
        tax_amount,
        total_amount,
        paid_amount: formData.payment_status === 'paid' ? total_amount : 0
      };

      const response = await fetch('/api/invoices/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create purchase invoice');
      }

      // Reset form
      setFormData({
        supplier_id: '',
        invoice_date: new Date().toISOString().split('T')[0],
        vendor_name: '',
        vendor_email: '',
        vendor_phone: '',
        tax_percentage: 0,
        payment_method: 'Cash',
        payment_status: 'paid',
        notes: ''
      });
      setItems([{ item_type: 'expense', item_id: null, description: '', quantity: 1, unit_price: 0, amount: 0 }]);
      setError('');

      // Close and notify success
      onClose();
      onSuccess();
    } catch (err) {
      console.error('Error creating purchase invoice:', err);
      setError(err.message || 'Failed to create purchase invoice');
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      supplier_id: '',
      invoice_date: new Date().toISOString().split('T')[0],
      vendor_name: '',
      vendor_email: '',
      vendor_phone: '',
      tax_percentage: 0,
      payment_method: 'Cash',
      payment_status: 'paid',
      notes: ''
    });
    setItems([{ item_type: 'expense', item_id: null, description: '', quantity: 1, unit_price: 0, amount: 0 }]);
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
            <h2 className="text-xl font-semibold">Create Purchase Invoice</h2>
            <button
              onClick={handleClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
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

              {dataLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#018790]"></div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Supplier and Vendor Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Supplier
                      </label>
                      <SearchableSelect
                        name="supplier_id"
                        options={supplierOptions}
                        value={formData.supplier_id}
                        onChange={(e) => handleSupplierChange(e.target.value)}
                        placeholder="Select Supplier (Optional)"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Invoice Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={formData.invoice_date}
                        onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Vendor Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.vendor_name}
                        onChange={(e) => setFormData({ ...formData, vendor_name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                        placeholder="Enter vendor name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Vendor Email</label>
                      <input
                        type="email"
                        value={formData.vendor_email}
                        onChange={(e) => setFormData({ ...formData, vendor_email: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                        placeholder="vendor@example.com"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Vendor Phone</label>
                      <input
                        type="tel"
                        value={formData.vendor_phone}
                        onChange={(e) => setFormData({ ...formData, vendor_phone: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
                        placeholder="Phone number"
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

                    <div className="border border-gray-200 rounded-lg overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-3 py-2 text-left text-xs font-medium text-gray-700">Description</th>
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
                                <input
                                  type="text"
                                  placeholder="Item description *"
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

                  {/* Payment Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Payment Method <span className="text-red-500">*</span>
                      </label>
                      <SearchableSelect
                        name="payment_method"
                        options={paymentMethodOptions}
                        value={formData.payment_method}
                        onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                        required={true}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Payment Status
                      </label>
                      <SearchableSelect
                        name="payment_status"
                        options={paymentStatusOptions}
                        value={formData.payment_status}
                        onChange={(e) => setFormData({ ...formData, payment_status: e.target.value })}
                      />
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

                    <div className="border-t border-gray-300 pt-3 flex justify-between text-lg font-bold">
                      <span className="text-gray-900">Total Amount:</span>
                      <span className="text-[#018790]">PKR {total_amount.toFixed(2)}</span>
                    </div>
                  </div>

                  {/* Notes */}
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

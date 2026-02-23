'use client';

import { useState, useEffect, use, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import {
  Plus,
  MoreHorizontal,
  FileText,
  Calendar,
  Mail,
  Phone,
  MapPin,
  Check,
  Edit,
  ChevronRight,
  X,
  Trash2,
  Pause,
  Play,
  XCircle,
  CheckCircle,
  AlertCircle,
  CreditCard,
  Building2,
  Wallet
} from 'lucide-react';

// Create Payment Modal Component
function CreatePaymentModal({ isOpen, onClose, customerId, onSuccess, onOptimisticAdd, showToast }) {
  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    payment_method: 'bank_transfer',
    transaction_id: ''
  });

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Create optimistic payment data
    const optimisticPayment = {
      id: `temp-${Date.now()}`,
      amount: parseFloat(formData.amount),
      description: formData.description,
      payment_method: formData.payment_method,
      transaction_id: formData.transaction_id,
      status: 'succeeded',
      payment_type: 'manual',
      payment_date: new Date().toISOString()
    };

    // Optimistic update - immediately add to UI
    if (onOptimisticAdd) {
      onOptimisticAdd(optimisticPayment);
    }

    // Close modal immediately
    onClose();
    setFormData({ amount: '', description: '', payment_method: 'bank_transfer', transaction_id: '' });

    if (showToast) {
      showToast('Payment created successfully');
    }

    // API call in background
    try {
      await fetch(`/api/customers/${customerId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          amount: parseFloat(formData.amount),
          status: 'succeeded',
          payment_type: 'manual'
        })
      });
      // Refresh to get actual ID from server
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error creating payment:', error);
      if (showToast) showToast('Failed to create payment', 'error');
      if (onSuccess) onSuccess(); // Revert by refetching
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg w-full max-w-md p-4 mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Create Payment</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount (PKR)</label>
            <input type="number" value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <input type="text" value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
            <select value={formData.payment_method} onChange={(e) => setFormData({...formData, payment_method: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
              <option value="bank_transfer">Bank Transfer</option>
              <option value="cash">Cash</option>
              <option value="jazzcash">JazzCash</option>
              <option value="easypaisa">EasyPaisa</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Transaction ID</label>
            <input type="text" value={formData.transaction_id} onChange={(e) => setFormData({...formData, transaction_id: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-md">Cancel</button>
            <button type="submit" className="px-3 py-1.5 text-sm bg-[#018790] text-white rounded-md hover:bg-[#016970]">
              Create Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Create Invoice Modal Component
function CreateInvoiceModal({ isOpen, onClose, customerId, onSuccess, onOptimisticAdd, showToast }) {
  const [formData, setFormData] = useState({
    total: '',
    frequency: 'one_time',
    due_date: '',
    notes: ''
  });

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Create optimistic invoice data
    const optimisticInvoice = {
      id: `temp-${Date.now()}`,
      invoice_number: `INV-${Date.now().toString().slice(-6)}`,
      total: parseFloat(formData.total),
      frequency: formData.frequency,
      due_date: formData.due_date,
      notes: formData.notes,
      status: 'open',
      issue_date: new Date().toISOString().split('T')[0]
    };

    // Optimistic update - immediately add to UI
    if (onOptimisticAdd) {
      onOptimisticAdd(optimisticInvoice);
    }

    // Close modal immediately
    onClose();
    setFormData({ total: '', frequency: 'one_time', due_date: '', notes: '' });

    if (showToast) {
      showToast('Invoice created successfully');
    }

    // API call in background
    try {
      await fetch(`/api/customers/${customerId}/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          total: parseFloat(formData.total),
          status: 'open',
          issue_date: new Date().toISOString().split('T')[0]
        })
      });
      // Refresh to get actual ID from server
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error creating invoice:', error);
      if (showToast) showToast('Failed to create invoice', 'error');
      if (onSuccess) onSuccess(); // Revert by refetching
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg w-full max-w-md p-4 mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Create Invoice</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Total Amount (PKR)</label>
            <input type="number" value={formData.total} onChange={(e) => setFormData({...formData, total: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
            <select value={formData.frequency} onChange={(e) => setFormData({...formData, frequency: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
              <option value="one_time">One-time</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
            <input type="date" value={formData.due_date} onChange={(e) => setFormData({...formData, due_date: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea value={formData.notes} onChange={(e) => setFormData({...formData, notes: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" rows="2" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-md">Cancel</button>
            <button type="submit" className="px-3 py-1.5 text-sm bg-[#018790] text-white rounded-md hover:bg-[#016970]">
              Create Invoice
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Create Subscription Modal Component
function CreateSubscriptionModal({ isOpen, onClose, customerId, onSuccess, onOptimisticAdd, showToast }) {
  const [formData, setFormData] = useState({
    product_name: '',
    frequency: 'monthly',
    amount: '',
    start_date: new Date().toISOString().split('T')[0]
  });

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const calculateNextBillingDate = (startDate, frequency) => {
    const date = new Date(startDate);
    switch (frequency) {
      case 'weekly': date.setDate(date.getDate() + 7); break;
      case 'monthly': date.setMonth(date.getMonth() + 1); break;
      case 'quarterly': date.setMonth(date.getMonth() + 3); break;
      case 'yearly': date.setFullYear(date.getFullYear() + 1); break;
    }
    return date.toISOString().split('T')[0];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const nextBillingDate = calculateNextBillingDate(formData.start_date, formData.frequency);

    // Create optimistic subscription data
    const optimisticSubscription = {
      id: `temp-${Date.now()}`,
      product_name: formData.product_name,
      frequency: formData.frequency,
      amount: parseFloat(formData.amount),
      status: 'active',
      next_billing_date: nextBillingDate,
      next_invoice_date: nextBillingDate,
      current_period_start: formData.start_date,
      current_period_end: nextBillingDate
    };

    // Optimistic update - immediately add to UI
    if (onOptimisticAdd) {
      onOptimisticAdd(optimisticSubscription);
    }

    // Close modal immediately
    onClose();
    setFormData({ product_name: '', frequency: 'monthly', amount: '', start_date: new Date().toISOString().split('T')[0] });

    if (showToast) {
      showToast('Subscription created successfully');
    }

    // API call in background
    try {
      await fetch(`/api/customers/${customerId}/subscriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          amount: parseFloat(formData.amount),
          status: 'active',
          next_invoice_date: nextBillingDate,
          current_period_start: formData.start_date,
          current_period_end: nextBillingDate
        })
      });
      // Refresh to get actual ID from server
      if (onSuccess) onSuccess();
    } catch (error) {
      console.error('Error creating subscription:', error);
      if (showToast) showToast('Failed to create subscription', 'error');
      if (onSuccess) onSuccess(); // Revert by refetching
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg w-full max-w-md p-4 mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Create Subscription</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
            <input type="text" value={formData.product_name} onChange={(e) => setFormData({...formData, product_name: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount (PKR)</label>
            <input type="number" value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Billing Frequency</label>
            <select value={formData.frequency} onChange={(e) => setFormData({...formData, frequency: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm">
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="quarterly">Quarterly</option>
              <option value="weekly">Weekly</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input type="date" value={formData.start_date} onChange={(e) => setFormData({...formData, start_date: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-md">Cancel</button>
            <button type="submit" className="px-3 py-1.5 text-sm bg-[#018790] text-white rounded-md hover:bg-[#016970]">
              Create Subscription
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Edit Details Modal Component
function EditDetailsModal({ isOpen, onClose, customer, onSuccess, onOptimisticUpdate, showToast }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: ''
  });

  useEffect(() => {
    if (customer) {
      setFormData({
        name: customer.name || '',
        email: customer.email || '',
        phone: customer.phone || '',
        address: customer.address || ''
      });
    }
  }, [customer]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Optimistic update - immediately update UI
    if (onOptimisticUpdate) {
      onOptimisticUpdate(formData);
    }

    // Close modal immediately
    onClose();

    if (showToast) {
      showToast('Customer updated successfully');
    }

    // API call in background
    try {
      await fetch(`/api/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
    } catch (error) {
      console.error('Error updating customer:', error);
      if (showToast) showToast('Failed to update customer', 'error');
      if (onSuccess) onSuccess(); // Revert by refetching
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg w-full max-w-md p-4 mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Edit Customer Details</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input type="text" value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input type="text" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <textarea value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm" rows="2" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-md">Cancel</button>
            <button type="submit" className="px-3 py-1.5 text-sm bg-[#018790] text-white rounded-md hover:bg-[#016970]">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Edit Metadata Modal Component
function EditMetadataModal({ isOpen, onClose, customer, onSuccess, onOptimisticUpdate, showToast }) {
  const [metadata, setMetadata] = useState([{ key: '', value: '' }]);

  useEffect(() => {
    if (customer && customer.metadata && typeof customer.metadata === 'object') {
      const entries = Object.entries(customer.metadata);
      if (entries.length > 0) {
        setMetadata(entries.map(([key, value]) => ({ key, value: String(value) })));
      } else {
        setMetadata([{ key: '', value: '' }]);
      }
    }
  }, [customer]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const addRow = () => setMetadata([...metadata, { key: '', value: '' }]);
  const removeRow = (index) => setMetadata(metadata.filter((_, i) => i !== index));
  const updateRow = (index, field, value) => {
    const updated = [...metadata];
    updated[index][field] = value;
    setMetadata(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const metadataObj = {};
    metadata.forEach(({ key, value }) => {
      if (key.trim()) metadataObj[key.trim()] = value;
    });

    // Optimistic update - immediately update UI
    if (onOptimisticUpdate) {
      onOptimisticUpdate({ metadata: metadataObj });
    }

    // Close modal immediately
    onClose();

    if (showToast) {
      showToast('Metadata updated successfully');
    }

    // API call in background
    try {
      await fetch(`/api/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metadata: metadataObj })
      });
    } catch (error) {
      console.error('Error updating metadata:', error);
      if (showToast) showToast('Failed to update metadata', 'error');
      if (onSuccess) onSuccess(); // Revert by refetching
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg w-full max-w-md p-4 mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Edit Metadata</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          {metadata.map((item, index) => (
            <div key={index} className="flex gap-2">
              <input type="text" placeholder="Key" value={item.key} onChange={(e) => updateRow(index, 'key', e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm" />
              <input type="text" placeholder="Value" value={item.value} onChange={(e) => updateRow(index, 'value', e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm" />
              <button type="button" onClick={() => removeRow(index)} className="p-2 text-gray-400 hover:text-red-500"><X className="w-4 h-4" /></button>
            </div>
          ))}
          <button type="button" onClick={addRow} className="text-sm text-[#018790] hover:underline">+ Add row</button>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-md">Cancel</button>
            <button type="submit" className="px-3 py-1.5 text-sm bg-[#018790] text-white rounded-md hover:bg-[#016970]">
              Save Metadata
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CustomerDetailsPage({ params }) {
  const router = useRouter();
  const { id } = use(params);
  const menuRef = useRef(null);

  const [customer, setCustomer] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);

  // Modals
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [showEditDetailsModal, setShowEditDetailsModal] = useState(false);
  const [showEditMetadataModal, setShowEditMetadataModal] = useState(false);

  // Subscription menu
  const [openSubscriptionMenuId, setOpenSubscriptionMenuId] = useState(null);
  const subscriptionMenuRef = useRef(null);

  // Toast notification
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: '', type: 'success' });
    }, 3000);
  };

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowHeaderMenu(false);
      }
      if (subscriptionMenuRef.current && !subscriptionMenuRef.current.contains(event.target)) {
        setOpenSubscriptionMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchData = async () => {
    try {
      const [customerRes, subsRes, paymentsRes, invoicesRes] = await Promise.all([
        fetch(`/api/customers/${id}`),
        fetch(`/api/customers/${id}/subscriptions`),
        fetch(`/api/customers/${id}/payments`),
        fetch(`/api/customers/${id}/invoices`)
      ]);

      if (customerRes.ok) {
        const data = await customerRes.json();
        setCustomer(data.customer);
      }
      if (subsRes.ok) {
        const data = await subsRes.json();
        setSubscriptions(data.subscriptions || []);
      }
      if (paymentsRes.ok) {
        const data = await paymentsRes.json();
        setPayments(data.payments || []);
      }
      if (invoicesRes.ok) {
        const data = await invoicesRes.json();
        setInvoices(data.invoices || []);
      }
    } catch (error) {
      console.error('Failed to fetch customer data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchData();
  }, [id]);

  const formatCurrency = (amount) => {
    return `Rs ${Math.round(amount || 0).toLocaleString()}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const getStatusBadge = (status) => {
    const config = {
      active: { bg: 'bg-green-100', text: 'text-green-700', icon: 'check' },
      succeeded: { bg: 'bg-green-100', text: 'text-green-700', icon: 'check' },
      paid: { bg: 'bg-green-100', text: 'text-green-700', icon: 'check' },
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: null },
      open: { bg: 'bg-blue-100', text: 'text-blue-700', icon: null },
      unpaid: { bg: 'bg-orange-100', text: 'text-orange-700', icon: 'x' },
      failed: { bg: 'bg-red-100', text: 'text-red-700', icon: 'x' },
      overdue: { bg: 'bg-red-100', text: 'text-red-700', icon: 'x' },
      paused: { bg: 'bg-gray-100', text: 'text-gray-600', icon: null },
      canceled: { bg: 'bg-gray-100', text: 'text-gray-500', icon: null }
    };
    const c = config[status] || config.pending;
    return (
      <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium ${c.bg} ${c.text}`}>
        {c.icon === 'check' && <Check className="w-3 h-3" />}
        {c.icon === 'x' && <X className="w-3 h-3" />}
        {status?.charAt(0).toUpperCase() + status?.slice(1)}
      </span>
    );
  };

  // Helper to get dynamic subscription payment status based on due date
  const getSubscriptionPaymentStatus = (sub) => {
    if (sub.status === 'canceled' || sub.status === 'paused') return sub.status;

    const nextBillingDate = sub.next_billing_date || sub.next_invoice_date;
    if (!nextBillingDate) return sub.status;

    const today = new Date();
    const dueDate = new Date(nextBillingDate);

    // If due date has passed and subscription is still active, it's unpaid
    if (dueDate < today && sub.status === 'active') {
      return 'unpaid';
    }

    return sub.status;
  };

  // Helper to get dynamic payment status
  const getPaymentDisplayStatus = (payment) => {
    if (payment.status === 'succeeded' || payment.status === 'paid') {
      return 'succeeded';
    }
    if (payment.status === 'failed') {
      return 'failed';
    }

    // Check if payment is overdue based on due_date
    if (payment.due_date) {
      const today = new Date();
      const dueDate = new Date(payment.due_date);
      if (dueDate < today && payment.status !== 'succeeded' && payment.status !== 'paid') {
        return 'failed';
      }
    }

    return payment.status || 'pending';
  };

  const totalSpend = payments.filter(p => p.status === 'succeeded').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0) || parseFloat(customer?.paid_amount || 0);

  // Subscription actions with optimistic updates
  const handleSubscriptionMenuClick = (e, subId) => {
    e.stopPropagation();
    setOpenSubscriptionMenuId(openSubscriptionMenuId === subId ? null : subId);
  };

  const handleCancelSubscription = async (subscription) => {
    // Optimistic update - immediately update UI
    setSubscriptions(prev => prev.map(s =>
      s.id === subscription.id ? { ...s, status: 'canceled' } : s
    ));
    setOpenSubscriptionMenuId(null);
    showToast(`Subscription "${subscription.product_name}" canceled successfully`);

    // API call in background
    try {
      await fetch(`/api/customers/${id}/subscriptions/${subscription.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'canceled' })
      });
    } catch (error) {
      console.error('Error canceling subscription:', error);
      // Revert on error
      fetchData();
      showToast('Failed to cancel subscription', 'error');
    }
  };

  const handlePauseSubscription = async (subscription) => {
    const newStatus = subscription.status === 'paused' ? 'active' : 'paused';
    const actionText = newStatus === 'paused' ? 'paused' : 'resumed';

    // Optimistic update - immediately update UI
    setSubscriptions(prev => prev.map(s =>
      s.id === subscription.id ? { ...s, status: newStatus } : s
    ));
    setOpenSubscriptionMenuId(null);
    showToast(`Subscription "${subscription.product_name}" ${actionText} successfully`);

    // API call in background
    try {
      await fetch(`/api/customers/${id}/subscriptions/${subscription.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
    } catch (error) {
      console.error('Error updating subscription:', error);
      // Revert on error
      fetchData();
      showToast('Failed to update subscription', 'error');
    }
  };

  const handleDeleteSubscription = async (subscription) => {
    // Optimistic update - immediately remove from UI
    setSubscriptions(prev => prev.filter(s => s.id !== subscription.id));
    setOpenSubscriptionMenuId(null);
    showToast(`Subscription "${subscription.product_name}" deleted successfully`);

    // API call in background
    try {
      await fetch(`/api/customers/${id}/subscriptions/${subscription.id}`, {
        method: 'DELETE'
      });
    } catch (error) {
      console.error('Error deleting subscription:', error);
      // Revert on error
      fetchData();
      showToast('Failed to delete subscription', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 ml-64 p-4">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </main>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 ml-64 p-4">
          <p className="text-gray-500">Customer not found</p>
          <button onClick={() => router.push('/customers')} className="text-[#018790] hover:underline mt-2">Back to customers</button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 ml-64">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <button onClick={() => router.push('/customers')} className="text-gray-500 hover:text-gray-700">Customers</button>
              <ChevronRight className="w-4 h-4 text-gray-400" />
              <span className="text-gray-900 font-medium">{customer.name}</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowPaymentModal(true)} className="px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
                Create payment
              </button>
              <button onClick={() => setShowInvoiceModal(true)} className="px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
                Create invoice
              </button>
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setShowHeaderMenu(!showHeaderMenu)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
                >
                  <MoreHorizontal className="w-5 h-5" />
                </button>
                {showHeaderMenu && (
                  <div className="absolute right-0 top-8 z-50 w-40 bg-white rounded-md shadow-lg border border-gray-200 py-1">
                    <button
                      onClick={() => { setShowEditDetailsModal(true); setShowHeaderMenu(false); }}
                      className="w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      Edit Customer
                    </button>
                    <button
                      onClick={() => { setShowSubscriptionModal(true); setShowHeaderMenu(false); }}
                      className="w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Subscription
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4">
          <div className="grid grid-cols-3 gap-4">
            {/* Left Column */}
            <div className="col-span-2 space-y-4">
              {/* Customer Header */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#018790] flex items-center justify-center text-white text-lg font-medium">
                  {customer.name?.charAt(0)?.toUpperCase() || 'C'}
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-gray-900">{customer.name}</h1>
                  <p className="text-sm text-gray-500">{customer.email}</p>
                </div>
              </div>

              {/* Subscriptions */}
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-900">Subscriptions</h2>
                  <button onClick={() => setShowSubscriptionModal(true)} className="p-1 text-gray-400 hover:text-gray-600"><Plus className="w-4 h-4" /></button>
                </div>
                {subscriptions.length === 0 ? (
                  <div className="p-4">
                    <p className="text-sm text-gray-500 text-center py-4">No subscriptions yet</p>
                  </div>
                ) : (
                  <>
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Frequency</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Next Invoice</th>
                          <th className="w-8 px-4 py-2"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {subscriptions.map((sub) => (
                          <tr key={sub.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded bg-gray-100 flex items-center justify-center">
                                  <FileText className="w-3.5 h-3.5 text-gray-500" />
                                </div>
                                <span className="text-sm text-gray-900">{sub.product_name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {getStatusBadge(getSubscriptionPaymentStatus(sub))}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              <span className="text-[#018790]">Billing {sub.frequency}</span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {(sub.next_billing_date || sub.next_invoice_date) ? (
                                <span>
                                  <span className={`${new Date(sub.next_billing_date || sub.next_invoice_date) < new Date() ? 'text-red-600' : 'text-[#018790]'}`}>
                                    {new Date(sub.next_billing_date || sub.next_invoice_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                  </span>
                                  {' for '}
                                  <span className="font-medium">{formatCurrency(sub.amount)}</span>
                                </span>
                              ) : '-'}
                            </td>
                          <td className="px-4 py-3 relative" ref={openSubscriptionMenuId === sub.id ? subscriptionMenuRef : null}>
                            <button
                              onClick={(e) => handleSubscriptionMenuClick(e, sub.id)}
                              className="p-1 text-gray-400 hover:text-gray-600 rounded hover:bg-gray-100"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                            {openSubscriptionMenuId === sub.id && (
                              <div className="absolute right-0 top-8 z-50 w-40 bg-white rounded-md shadow-lg border border-gray-200 py-1">
                                {sub.status === 'active' && (
                                  <button
                                    onClick={() => handlePauseSubscription(sub)}
                                    className="w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                  >
                                    <Pause className="w-3.5 h-3.5" />
                                    Pause
                                  </button>
                                )}
                                {sub.status === 'paused' && (
                                  <button
                                    onClick={() => handlePauseSubscription(sub)}
                                    className="w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                  >
                                    <Play className="w-3.5 h-3.5" />
                                    Resume
                                  </button>
                                )}
                                {sub.status !== 'canceled' && (
                                  <button
                                    onClick={() => handleCancelSubscription(sub)}
                                    className="w-full px-3 py-1.5 text-left text-sm text-orange-600 hover:bg-orange-50 flex items-center gap-2"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    Cancel
                                  </button>
                                )}
                                <button
                                  onClick={() => handleDeleteSubscription(sub)}
                                  className="w-full px-3 py-1.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                      </tbody>
                    </table>
                    <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-500">
                      {subscriptions.length} result{subscriptions.length !== 1 ? 's' : ''}
                    </div>
                  </>
                )}
              </div>

              {/* Payments */}
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-900">Payments</h2>
                  <button onClick={() => setShowPaymentModal(true)} className="p-1 text-gray-400 hover:text-gray-600"><Plus className="w-4 h-4" /></button>
                </div>
                {payments.length === 0 ? (
                  <div className="p-4">
                    <p className="text-sm text-gray-500 text-center py-4">No payments yet</p>
                  </div>
                ) : (
                  <>
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {payments.map((payment) => (
                          <tr key={payment.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3">
                              <span className="text-sm font-medium text-gray-900">{formatCurrency(payment.amount)}</span>
                            </td>
                            <td className="px-4 py-3">{getStatusBadge(getPaymentDisplayStatus(payment))}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">{payment.description || payment.payment_type || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {payment.payment_date ? new Date(payment.payment_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-500">
                      {payments.length} result{payments.length !== 1 ? 's' : ''}
                    </div>
                  </>
                )}
              </div>

              {/* Invoices */}
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-900">Invoices</h2>
                  <button onClick={() => setShowInvoiceModal(true)} className="p-1 text-gray-400 hover:text-gray-600"><Plus className="w-4 h-4" /></button>
                </div>
                {invoices.length === 0 ? (
                  <div className="p-4">
                    <p className="text-sm text-gray-500 text-center py-4">No invoices yet</p>
                  </div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Invoice #</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Due Date</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {invoices.map((invoice) => (
                        <tr key={invoice.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <span className="text-sm font-medium text-[#018790]">{invoice.invoice_number}</span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">{formatCurrency(invoice.total)}</td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                          </td>
                          <td className="px-4 py-3">{getStatusBadge(invoice.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Related Guest Payments */}
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-200">
                  <h2 className="text-sm font-semibold text-gray-900">Related Guest Payments</h2>
                </div>
                <div className="p-4">
                  {payments.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">No guest payments recorded</p>
                  ) : (
                    <div className="space-y-3">
                      {/* Summary Card */}
                      <div className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-full bg-[#018790] flex items-center justify-center text-white font-medium">
                            {customer.name?.charAt(0)?.toUpperCase() || 'C'}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{customer.name}</p>
                            <p className="text-xs text-gray-500">{customer.email || 'No email'}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Total Amount Paid</p>
                            <p className="text-lg font-semibold text-[#018790]">
                              {formatCurrency(payments.filter(p => p.status === 'succeeded').reduce((sum, p) => sum + parseFloat(p.amount || 0), 0))}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Last Payment Date</p>
                            <p className="text-sm font-medium text-gray-900">
                              {payments.length > 0 && payments[0].payment_date
                                ? new Date(payments[0].payment_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                                : '-'}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Payment History List */}
                      <div className="border border-gray-200 rounded-lg divide-y divide-gray-100">
                        {payments.slice(0, 5).map((payment) => (
                          <div key={payment.id} className="px-4 py-3 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                payment.status === 'succeeded' ? 'bg-green-100' : 'bg-yellow-100'
                              }`}>
                                {payment.status === 'succeeded' ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <AlertCircle className="w-4 h-4 text-yellow-600" />
                                )}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">{formatCurrency(payment.amount)}</p>
                                <p className="text-xs text-gray-500">{payment.description || payment.payment_method || 'Payment'}</p>
                              </div>
                            </div>
                            <p className="text-xs text-gray-500">
                              {payment.payment_date
                                ? new Date(payment.payment_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                                : '-'}
                            </p>
                          </div>
                        ))}
                      </div>

                      {payments.length > 5 && (
                        <p className="text-xs text-center text-gray-500">
                          +{payments.length - 5} more payments
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Payment Methods */}
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-200">
                  <h2 className="text-sm font-semibold text-gray-900">Payment Methods</h2>
                </div>
                <div className="p-4">
                  {payments.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">No payment methods recorded</p>
                  ) : (
                    <div className="space-y-3">
                      {/* Get unique payment methods from payments */}
                      {(() => {
                        const methodsMap = new Map();
                        payments.forEach(p => {
                          const method = p.payment_method || 'other';
                          if (!methodsMap.has(method)) {
                            methodsMap.set(method, {
                              method,
                              count: 1,
                              lastUsed: p.payment_date,
                              transactions: [p]
                            });
                          } else {
                            const existing = methodsMap.get(method);
                            existing.count++;
                            existing.transactions.push(p);
                            if (new Date(p.payment_date) > new Date(existing.lastUsed)) {
                              existing.lastUsed = p.payment_date;
                            }
                          }
                        });
                        return Array.from(methodsMap.values()).map((methodData, idx) => (
                          <div key={idx} className="border border-gray-200 rounded-lg p-3">
                            <div className="flex items-start gap-3">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                methodData.method === 'jazzcash' ? 'bg-red-100' :
                                methodData.method === 'easypaisa' ? 'bg-green-100' :
                                methodData.method === 'bank_transfer' ? 'bg-blue-100' :
                                methodData.method === 'cash' ? 'bg-yellow-100' : 'bg-gray-100'
                              }`}>
                                {methodData.method === 'jazzcash' && <Wallet className="w-5 h-5 text-red-600" />}
                                {methodData.method === 'easypaisa' && <Wallet className="w-5 h-5 text-green-600" />}
                                {methodData.method === 'bank_transfer' && <Building2 className="w-5 h-5 text-blue-600" />}
                                {methodData.method === 'cash' && <CreditCard className="w-5 h-5 text-yellow-600" />}
                                {!['jazzcash', 'easypaisa', 'bank_transfer', 'cash'].includes(methodData.method) &&
                                  <CreditCard className="w-5 h-5 text-gray-600" />}
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center justify-between">
                                  <p className="text-sm font-medium text-gray-900 capitalize">
                                    {methodData.method === 'bank_transfer' ? 'Bank Transfer' :
                                     methodData.method === 'jazzcash' ? 'JazzCash' :
                                     methodData.method === 'easypaisa' ? 'EasyPaisa' :
                                     methodData.method.charAt(0).toUpperCase() + methodData.method.slice(1)}
                                  </p>
                                  <span className="text-xs text-gray-500">{methodData.count} transaction{methodData.count > 1 ? 's' : ''}</span>
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  Last used: {methodData.lastUsed
                                    ? new Date(methodData.lastUsed).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                                    : '-'}
                                </p>
                                {/* Show recent transaction IDs */}
                                {methodData.transactions.filter(t => t.transaction_id).length > 0 && (
                                  <div className="mt-2 space-y-1">
                                    <p className="text-xs text-gray-500 font-medium">Recent Transaction IDs:</p>
                                    {methodData.transactions
                                      .filter(t => t.transaction_id)
                                      .slice(0, 3)
                                      .map((t, tidx) => (
                                        <div key={tidx} className="flex items-center justify-between text-xs bg-gray-50 rounded px-2 py-1">
                                          <span className="font-mono text-gray-600">{t.transaction_id}</span>
                                          <span className="text-gray-400">
                                            {t.payment_date
                                              ? new Date(t.payment_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                                              : ''}
                                          </span>
                                        </div>
                                      ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              {/* Insights */}
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-200">
                  <h2 className="text-sm font-semibold text-gray-900">Insights</h2>
                </div>
                <div className="p-4 space-y-4">
                  {/* Total Spend */}
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-500">Total spend</p>
                      <div className="h-6 w-20 bg-gradient-to-r from-green-100 to-green-200 rounded flex items-end justify-end px-1">
                        <div className="h-4 w-1 bg-green-400 rounded-t mx-px"></div>
                        <div className="h-3 w-1 bg-green-400 rounded-t mx-px"></div>
                        <div className="h-5 w-1 bg-green-400 rounded-t mx-px"></div>
                        <div className="h-2 w-1 bg-green-400 rounded-t mx-px"></div>
                        <div className="h-4 w-1 bg-green-400 rounded-t mx-px"></div>
                      </div>
                    </div>
                    <p className="text-xl font-semibold text-gray-900">{formatCurrency(totalSpend || customer.paid_amount || 0)}</p>
                    <p className="text-xs text-gray-400">{payments.length || customer.transaction_count || 0} transactions</p>
                  </div>

                  {/* Timeline hint */}
                  <div className="flex justify-between text-xs text-gray-400 -mt-1">
                    <span>{new Date(new Date().setMonth(new Date().getMonth() - 1)).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                    <span>{new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                  </div>

                  {/* MRR */}
                  <div className="pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-500">MRR</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {formatCurrency(subscriptions.filter(s => s.status === 'active' && s.frequency === 'monthly').reduce((sum, s) => sum + parseFloat(s.amount || 0), 0) || customer.mrr || 0)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-900">Details</h2>
                  <button onClick={() => setShowEditDetailsModal(true)} className="p-1 text-gray-400 hover:text-gray-600"><Edit className="w-4 h-4" /></button>
                </div>
                <div className="p-4 space-y-3 text-sm">
                  <div>
                    <p className="text-xs text-gray-500">Customer ID</p>
                    <p className="text-gray-900 font-mono text-xs">cust_{String(customer.id).padStart(6, '0')}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Customer since</p>
                    <p className="text-gray-900 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-gray-400" />
                      {formatDate(customer.created_at)}
                    </p>
                  </div>
                  {customer.email && (
                    <div>
                      <p className="text-xs text-gray-500">Billing emails</p>
                      <p className="text-gray-900 flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-gray-400" />
                        {customer.email}
                      </p>
                    </div>
                  )}
                  {customer.phone && (
                    <div>
                      <p className="text-xs text-gray-500">Phone</p>
                      <p className="text-gray-900 flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-gray-400" />
                        {customer.phone}
                      </p>
                    </div>
                  )}
                  {customer.address && (
                    <div>
                      <p className="text-xs text-gray-500">Address</p>
                      <p className="text-gray-900 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        {customer.address}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata */}
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-gray-900">Metadata</h2>
                  <button onClick={() => setShowEditMetadataModal(true)} className="p-1 text-gray-400 hover:text-gray-600"><Edit className="w-4 h-4" /></button>
                </div>
                <div className="p-4">
                  {customer.metadata && Object.keys(customer.metadata).length > 0 ? (
                    <div className="space-y-2">
                      {Object.entries(customer.metadata).map(([key, value]) => (
                        <div key={key} className="flex justify-between text-sm">
                          <span className="text-gray-500">{key}</span>
                          <span className="text-gray-900">{String(value)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-gray-200 rounded p-3 text-center text-xs text-gray-400">
                      No metadata
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modals */}
        <CreatePaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          customerId={id}
          onSuccess={fetchData}
          onOptimisticAdd={(payment) => setPayments(prev => [payment, ...prev])}
          showToast={showToast}
        />
        <CreateInvoiceModal
          isOpen={showInvoiceModal}
          onClose={() => setShowInvoiceModal(false)}
          customerId={id}
          onSuccess={fetchData}
          onOptimisticAdd={(invoice) => setInvoices(prev => [invoice, ...prev])}
          showToast={showToast}
        />
        <CreateSubscriptionModal
          isOpen={showSubscriptionModal}
          onClose={() => setShowSubscriptionModal(false)}
          customerId={id}
          onSuccess={fetchData}
          onOptimisticAdd={(sub) => setSubscriptions(prev => [...prev, sub])}
          showToast={showToast}
        />
        <EditDetailsModal
          isOpen={showEditDetailsModal}
          onClose={() => setShowEditDetailsModal(false)}
          customer={customer}
          onSuccess={fetchData}
          onOptimisticUpdate={(data) => setCustomer(prev => ({ ...prev, ...data }))}
          showToast={showToast}
        />
        <EditMetadataModal
          isOpen={showEditMetadataModal}
          onClose={() => setShowEditMetadataModal(false)}
          customer={customer}
          onSuccess={fetchData}
          onOptimisticUpdate={(data) => setCustomer(prev => ({ ...prev, ...data }))}
          showToast={showToast}
        />

        {/* Toast Notification */}
        {toast.show && (
          <div className="fixed top-6 right-6 z-[9999] animate-in slide-in-from-top-2 duration-300">
            <div className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border ${
              toast.type === 'success'
                ? 'bg-white border-green-200'
                : 'bg-white border-red-200'
            }`}>
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                toast.type === 'success'
                  ? 'bg-green-100'
                  : 'bg-red-100'
              }`}>
                {toast.type === 'success' ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600" />
                )}
              </div>
              <div>
                <p className={`text-sm font-medium ${
                  toast.type === 'success' ? 'text-green-800' : 'text-red-800'
                }`}>
                  {toast.type === 'success' ? 'Success' : 'Error'}
                </p>
                <p className="text-sm text-gray-600">{toast.message}</p>
              </div>
              <button
                onClick={() => setToast({ ...toast, show: false })}
                className="flex-shrink-0 ml-2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

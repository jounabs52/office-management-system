'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { FileText, DollarSign, ShoppingBag, Package, Eye, Trash2, Printer } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';
import ViewPurchaseInvoiceModal from './ViewPurchaseInvoiceModal';
import DeletePurchaseInvoiceModal from './DeletePurchaseInvoiceModal';

export default function PurchaseInvoiceContent() {
  const [allInvoices, setAllInvoices] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSupplier, setSelectedSupplier] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');

  // Modals
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Fetch suppliers and invoices in parallel for faster initial load
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [suppliersRes, invoicesRes] = await Promise.all([
          fetch('/api/suppliers'),
          fetch('/api/invoices/purchase')
        ]);

        if (suppliersRes.ok) {
          const supplierData = await suppliersRes.json();
          setSuppliers(supplierData.suppliers || []);
        }

        if (invoicesRes.ok) {
          const invoiceData = await invoicesRes.json();
          setAllInvoices(invoiceData.invoices || []);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Client-side filtering for instant results
  const filteredInvoices = useMemo(() => {
    return allInvoices.filter(invoice => {
      const supplierMatch = selectedSupplier === 'all' || invoice.supplier_id === parseInt(selectedSupplier);
      const statusMatch = paymentStatus === 'all' || invoice.payment_status === paymentStatus;
      return supplierMatch && statusMatch;
    });
  }, [allInvoices, selectedSupplier, paymentStatus]);

  // Calculate stats from filtered data
  const stats = useMemo(() => {
    const now = new Date();
    const thisMonthInvoices = filteredInvoices.filter(inv => {
      const invDate = new Date(inv.invoice_date);
      return invDate.getMonth() === now.getMonth() && invDate.getFullYear() === now.getFullYear();
    });

    const uniqueSuppliers = [...new Set(filteredInvoices.map(inv => inv.supplier_id).filter(Boolean))];

    return {
      total_purchases: filteredInvoices.length,
      total_amount: filteredInvoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0),
      suppliers_count: uniqueSuppliers.length,
      this_month: thisMonthInvoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0)
    };
  }, [filteredInvoices]);

  // Refresh invoices after operations
  const refreshInvoices = useCallback(async () => {
    try {
      const response = await fetch('/api/invoices/purchase');
      if (response.ok) {
        const data = await response.json();
        setAllInvoices(data.invoices || []);
      }
    } catch (error) {
      console.error('Error refreshing invoices:', error);
    }
  }, []);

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
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    if (status === 'paid') {
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">Paid</span>;
    } else if (status === 'unpaid') {
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">Unpaid</span>;
    } else if (status === 'partial') {
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">Partial</span>;
    }
    return null;
  };

  // Memoized supplier and status options
  const supplierOptions = useMemo(() => [
    { value: 'all', label: 'All Suppliers' },
    ...suppliers.map(supplier => ({
      value: supplier.id.toString(),
      label: supplier.business_name || supplier.name
    }))
  ], [suppliers]);

  const statusOptions = useMemo(() => [
    { value: 'all', label: 'All Status' },
    { value: 'paid', label: 'Paid' },
    { value: 'unpaid', label: 'Unpaid' },
    { value: 'partial', label: 'Partial' }
  ], []);

  return (
    <div className="pr-6 pt-4 pb-6 md:pr-8 md:pt-5 md:pb-8 overflow-x-hidden w-full">
      <div className="space-y-3 md:space-y-4 w-full overflow-x-hidden">
        {/* Header */}
        <div className="mb-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
              Purchase Invoices
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Auto-generated from Payment Out transactions
            </p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-4">
          {/* Total Purchases */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Purchases</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {stats.total_purchases}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <ShoppingBag className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Total Amount */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Amount</p>
                <p className="text-lg md:text-xl font-bold text-neutral-900 mt-1">
                  {formatCurrency(stats.total_amount)}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Suppliers */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Suppliers</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {stats.suppliers_count}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <Package className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          {/* This Month */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">This Month</p>
                <p className="text-lg md:text-xl font-bold text-neutral-900 mt-1">
                  {formatCurrency(stats.this_month)}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <FileText className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters - Condensed Width */}
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Supplier Dropdown - Condensed */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                Filter by Supplier
              </label>
              <SearchableSelect
                options={supplierOptions}
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value)}
                placeholder="All Suppliers"
              />
            </div>

            {/* Payment Status Dropdown - Condensed */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                Filter by Status
              </label>
              <SearchableSelect
                options={statusOptions}
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                placeholder="All Status"
              />
            </div>
          </div>
        </div>

        {/* Purchase Invoices Table - With Horizontal Scroll */}
        <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden w-full">
          <style jsx>{`
            .scrollbar-hide::-webkit-scrollbar {
              display: none;
            }
            .scrollbar-hide {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
            .table-scroll-container {
              width: 100%;
              overflow-x: auto;
              overflow-y: visible;
            }
          `}</style>

          {/* Table wrapper with horizontal scroll */}
          <div className="table-scroll-container scrollbar-hide">
            <table className="w-full" style={{ minWidth: 'max-content' }}>
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Invoice ID</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Vendor Name & Phone</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Date</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Total</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Status</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#018790]"></div>
                        <p className="text-sm text-neutral-500">Loading invoices...</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <div className="w-12 h-12 bg-neutral-100 rounded-full flex items-center justify-center">
                          <FileText className="w-6 h-6 text-neutral-400" />
                        </div>
                        <p className="text-sm font-medium text-neutral-900">No purchase invoices found</p>
                        <p className="text-xs text-neutral-500">Invoices will appear here when you record payments</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="px-6 py-3 text-sm font-semibold text-[#018790] whitespace-nowrap">
                        {invoice.invoice_number}
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap">
                        <div className="min-w-[220px]">
                          <div className="text-sm font-medium text-neutral-900">{invoice.vendor_name}</div>
                          {invoice.vendor_phone && (
                            <div className="text-xs text-neutral-500">{invoice.vendor_phone}</div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-3 text-sm text-neutral-600 whitespace-nowrap">
                        {formatDate(invoice.invoice_date)}
                      </td>
                      <td className="px-6 py-3 text-sm text-right font-medium text-neutral-900 whitespace-nowrap">
                        {formatCurrency(invoice.total_amount)}
                      </td>
                      <td className="px-6 py-3 text-center whitespace-nowrap">
                        {getStatusBadge(invoice.payment_status)}
                      </td>
                      <td className="px-6 py-3 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedInvoice(invoice);
                              setShowViewModal(true);
                            }}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedInvoice(invoice);
                              setShowDeleteModal(true);
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => window.print()}
                            className="p-1.5 text-purple-600 hover:bg-purple-50 rounded transition-colors"
                            title="Print"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modals */}
        <ViewPurchaseInvoiceModal
          isOpen={showViewModal}
          onClose={() => {
            setShowViewModal(false);
            setSelectedInvoice(null);
          }}
          invoiceId={selectedInvoice?.id}
        />

        <DeletePurchaseInvoiceModal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false);
            setSelectedInvoice(null);
          }}
          invoice={selectedInvoice}
          onSuccess={() => {
            refreshInvoices();
            setShowDeleteModal(false);
            setSelectedInvoice(null);
          }}
        />
      </div>
    </div>
  );
}

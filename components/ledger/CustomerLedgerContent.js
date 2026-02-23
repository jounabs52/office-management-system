'use client';

import { useState, useEffect, useMemo } from 'react';
import { DollarSign, CheckCircle, Clock, Wallet } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

export default function CustomerLedgerContent() {
  const [allEntries, setAllEntries] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');

  // Memoized options for searchable dropdowns
  const customerOptions = useMemo(() => [
    { value: 'all', label: 'All Customers' },
    ...customers.map(customer => ({
      value: customer.id.toString(),
      label: customer.business_name || customer.name
    }))
  ], [customers]);

  const statusOptions = useMemo(() => [
    { value: 'all', label: 'All Status' },
    { value: 'paid', label: 'Paid' },
    { value: 'pending', label: 'Pending' },
    { value: 'partial', label: 'Partial' }
  ], []);

  // Parallel data fetching for faster performance
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [customersRes, ledgerRes] = await Promise.all([
          fetch('/api/customers'),
          fetch('/api/ledger/customer')
        ]);

        if (customersRes.ok) {
          const data = await customersRes.json();
          setCustomers(data.customers || []);
        }

        if (ledgerRes.ok) {
          const data = await ledgerRes.json();
          setAllEntries(data.entries || []);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter entries client-side for instant filtering
  const filteredEntries = useMemo(() => {
    return allEntries.filter(entry => {
      const customerMatch = selectedCustomer === 'all' || entry.entity_id === parseInt(selectedCustomer);
      const statusMatch = paymentStatus === 'all' || entry.payment_status === paymentStatus;
      return customerMatch && statusMatch;
    });
  }, [allEntries, selectedCustomer, paymentStatus]);

  // Calculate stats from filtered entries
  const stats = useMemo(() => {
    const totalDebit = filteredEntries.reduce((sum, e) => sum + (parseFloat(e.debit) || 0), 0);
    const totalCredit = filteredEntries.reduce((sum, e) => sum + (parseFloat(e.credit) || 0), 0);
    const pendingAmount = filteredEntries
      .filter(e => e.payment_status === 'pending' || e.payment_status === 'partial')
      .reduce((sum, e) => sum + (parseFloat(e.debit) || 0) - (parseFloat(e.credit) || 0), 0);
    const paidAmount = filteredEntries
      .filter(e => e.payment_status === 'paid')
      .reduce((sum, e) => sum + (parseFloat(e.credit) || 0), 0);
    const overallBalance = totalDebit - totalCredit;

    return {
      total_debit: totalDebit,
      total_credit: totalCredit,
      pending_amount: pendingAmount,
      paid_amount: paidAmount,
      overall_balance: overallBalance
    };
  }, [filteredEntries]);

  // Count entries by status
  const entryCounts = useMemo(() => {
    const total = filteredEntries.length;
    const pending = filteredEntries.filter(e => e.payment_status === 'pending' || e.payment_status === 'partial').length;
    const paid = filteredEntries.filter(e => e.payment_status === 'paid').length;
    return { total, pending, paid };
  }, [filteredEntries]);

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

  const generateReference = (entry) => {
    const date = new Date(entry.entry_date);
    const year = date.getFullYear();
    const id = String(entry.id).padStart(5, '0');
    return `CL-${year}-${id}`;
  };

  const getEntryType = (entry) => {
    if (entry.reference_type === 'invoice' || entry.reference_type === 'sale') {
      return 'Invoice';
    } else if (entry.reference_type === 'payment') {
      return 'Payment';
    }
    return entry.reference_type || '-';
  };

  const getReference = (entry) => {
    if (!entry.reference_id) return '-';

    if (entry.reference_type === 'invoice' || entry.reference_type === 'sale') {
      return `INV-${entry.reference_id}`;
    } else if (entry.reference_type === 'payment') {
      return `PAY-${entry.reference_id}`;
    }
    return `REF-${entry.reference_id}`;
  };

  const getStatusBadge = (status) => {
    if (status === 'paid') {
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">Paid</span>;
    } else if (status === 'pending') {
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">Pending</span>;
    } else if (status === 'partial') {
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">Partial</span>;
    }
    return null;
  };

  return (
    <div className="pr-6 pt-4 pb-6 md:pr-8 md:pt-5 md:pb-8 overflow-x-hidden w-full">
      <div className="space-y-3 md:space-y-4 w-full overflow-x-hidden">
        {/* Header */}
        <div className="mb-4">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
            Customer Ledger
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            View and manage all customer payment transactions
          </p>
        </div>

        {/* Stats Cards - Matching Employee Page */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {/* Total Entries */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Entries</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {entryCounts.total}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Total Balance */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-neutral-600 font-medium">Total Balance</p>
                <p className="text-lg md:text-xl font-bold text-neutral-900 mt-1 truncate">
                  {formatCurrency(stats.overall_balance)}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm flex-shrink-0">
                <Wallet className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Pending */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Pending</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {entryCounts.pending}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <Clock className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Paid */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Paid</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {entryCounts.paid}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters - Condensed Width */}
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Customer Dropdown - Condensed */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                Filter by Customer
              </label>
              <SearchableSelect
                options={customerOptions}
                value={selectedCustomer}
                onChange={(e) => setSelectedCustomer(e.target.value)}
                placeholder="All Customers"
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

        {/* Ledger Table - Optimized */}
        <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden w-full">
          {/* Table wrapper */}
          <div className="w-full overflow-x-auto">
            <table className="w-full" style={{ minWidth: 'max-content' }}>
              {/* Sticky Header */}
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Entry ID
                  </th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Customer
                  </th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Type
                  </th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Reference
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Debit
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Credit
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Balance
                  </th>
                  <th className="px-3 py-2.5 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {loading ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-8 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#018790]"></div>
                        <p className="text-sm text-neutral-500">Loading ledger entries...</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredEntries.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-4 py-12 text-center">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <div className="w-12 h-12 bg-neutral-100 rounded-full flex items-center justify-center">
                          <DollarSign className="w-6 h-6 text-neutral-400" />
                        </div>
                        <p className="text-sm font-medium text-neutral-900">No ledger entries found</p>
                        <p className="text-xs text-neutral-500">Try adjusting your filters</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredEntries.map((entry) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-neutral-50 transition-colors"
                    >
                      <td className="px-3 py-2.5 text-sm font-semibold text-[#018790] whitespace-nowrap">
                        {generateReference(entry)}
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <div className="text-sm font-medium text-neutral-900">
                          {entry.customer?.business_name || entry.customer?.name || '-'}
                        </div>
                        {entry.customer?.email && (
                          <div className="text-xs text-neutral-500">{entry.customer.email}</div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-sm font-medium text-neutral-700 whitespace-nowrap">
                        {getEntryType(entry)}
                      </td>
                      <td className="px-3 py-2.5 text-sm font-medium text-[#018790] whitespace-nowrap">
                        {getReference(entry)}
                      </td>
                      <td className="px-3 py-2.5 text-sm text-right font-medium whitespace-nowrap">
                        {entry.debit > 0 ? (
                          <span className="text-red-600">{formatCurrency(entry.debit)}</span>
                        ) : (
                          <span className="text-neutral-400">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-sm text-right font-medium whitespace-nowrap">
                        {entry.credit > 0 ? (
                          <span className="text-green-600">{formatCurrency(entry.credit)}</span>
                        ) : (
                          <span className="text-neutral-400">-</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-sm text-right font-bold text-neutral-900 whitespace-nowrap">
                        {formatCurrency(entry.balance)}
                      </td>
                      <td className="px-3 py-2.5 text-sm text-neutral-600 text-center whitespace-nowrap">
                        {formatDate(entry.entry_date)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

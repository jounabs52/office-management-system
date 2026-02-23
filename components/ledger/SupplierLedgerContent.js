'use client';

import { useState, useEffect, useMemo } from 'react';
import { DollarSign, Receipt, FileText, ShoppingCart } from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';

export default function SupplierLedgerContent() {
  const [allEntries, setAllEntries] = useState([]);
  const [expenseTitles, setExpenseTitles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTitle, setSelectedTitle] = useState('all');

  // Memoized options for searchable dropdown
  const titleOptions = useMemo(() => [
    { value: 'all', label: 'All Expense Titles' },
    ...expenseTitles.map(title => ({
      value: title,
      label: title
    }))
  ], [expenseTitles]);

  // Parallel data fetching for faster performance
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [titlesRes, ledgerRes] = await Promise.all([
          fetch('/api/expenses/titles'),
          fetch('/api/ledger/supplier')
        ]);

        if (titlesRes.ok) {
          const data = await titlesRes.json();
          setExpenseTitles(data.titles || []);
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
    if (selectedTitle === 'all') return allEntries;
    return allEntries.filter(entry => entry.expense_title === selectedTitle);
  }, [allEntries, selectedTitle]);

  // Calculate stats from filtered entries
  const stats = useMemo(() => {
    const totalDebit = filteredEntries.reduce((sum, e) => sum + (parseFloat(e.debit) || 0), 0);
    const totalCredit = filteredEntries.reduce((sum, e) => sum + (parseFloat(e.credit) || 0), 0);
    const totalCount = filteredEntries.length;

    const byTitle = {};
    filteredEntries.forEach(entry => {
      const title = entry.expense_title || '-';
      if (!byTitle[title]) {
        byTitle[title] = { total_debit: 0, total_credit: 0, count: 0 };
      }
      byTitle[title].total_debit += parseFloat(entry.debit) || 0;
      byTitle[title].total_credit += parseFloat(entry.credit) || 0;
      byTitle[title].count += 1;
    });

    return {
      total_debit: totalDebit,
      total_credit: totalCredit,
      total_expenses: totalDebit, // For backward compatibility with the stats cards
      total_count: totalCount,
      by_title: byTitle
    };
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
    return `SL-${year}-${id}`;
  };

  const getEntryType = (entry) => {
    if (entry.reference_type === 'expense') {
      return 'Expense';
    } else if (entry.reference_type === 'payment') {
      return 'Payment';
    }
    return entry.reference_type || '-';
  };

  const getReference = (entry) => {
    if (!entry.reference_id) return '-';

    if (entry.reference_type === 'expense') {
      return `EXP-${entry.reference_id}`;
    } else if (entry.reference_type === 'payment') {
      return `PAY-${entry.reference_id}`;
    }
    return `REF-${entry.reference_id}`;
  };

  const getPaymentMethodBadge = (method) => {
    const colors = {
      'Cash': 'bg-green-100 text-green-700',
      'Bank Transfer': 'bg-blue-100 text-blue-700',
      'EasyPaisa': 'bg-purple-100 text-purple-700',
      'JazzCash': 'bg-red-100 text-red-700',
      'Card': 'bg-yellow-100 text-yellow-700',
    };
    const color = colors[method] || 'bg-gray-100 text-gray-700';
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${color}`}>
        {method}
      </span>
    );
  };

  return (
    <div className="pr-6 pt-4 pb-6 md:pr-8 md:pt-5 md:pb-8 overflow-x-hidden w-full">
      <div className="space-y-3 md:space-y-4 w-full overflow-x-hidden">
        {/* Header */}
        <div className="mb-4">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
            Expense Ledger
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            View and track all expense transactions
          </p>
        </div>

        {/* Stats Cards - Matching Customer Ledger Page */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {/* Total Expenses */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-neutral-600 font-medium">Total Expenses</p>
                <p className="text-lg md:text-xl font-bold text-neutral-900 mt-1 truncate">
                  {formatCurrency(stats.total_expenses)}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm flex-shrink-0">
                <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Total Transactions */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Transactions</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {stats.total_count}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <ShoppingCart className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Expense Categories */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Categories</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {Object.keys(stats.by_title).length}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <FileText className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          {/* Average Expense */}
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-neutral-600 font-medium">Avg. Expense</p>
                <p className="text-lg md:text-xl font-bold text-neutral-900 mt-1 truncate">
                  {formatCurrency(stats.total_count > 0 ? stats.total_expenses / stats.total_count : 0)}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm flex-shrink-0">
                <Receipt className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters - Condensed Width */}
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Expense Title Dropdown - Condensed */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">
                Filter by Expense Title
              </label>
              <SearchableSelect
                options={titleOptions}
                value={selectedTitle}
                onChange={(e) => setSelectedTitle(e.target.value)}
                placeholder="All Expense Titles"
              />
            </div>
          </div>
        </div>

        {/* Expense Table - With Horizontal Scroll */}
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
              {/* Sticky Header */}
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Entry ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Supplier / Title
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Reference
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Debit
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Credit
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Balance
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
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
                          <Receipt className="w-6 h-6 text-neutral-400" />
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
                      <td className="px-4 py-3 text-sm font-semibold text-[#018790] whitespace-nowrap">
                        {generateReference(entry)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-neutral-900">{entry.supplier_name || entry.expense_title || '-'}</div>
                        {entry.category_name && entry.category_name !== '-' && (
                          <div className="text-xs text-neutral-500">{entry.category_name}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-neutral-700 whitespace-nowrap">
                        {getEntryType(entry)}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-[#018790] whitespace-nowrap">
                        {getReference(entry)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-medium whitespace-nowrap">
                        {entry.debit > 0 ? (
                          <span className="text-red-600">{formatCurrency(entry.debit)}</span>
                        ) : (
                          <span className="text-neutral-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-medium whitespace-nowrap">
                        {entry.credit > 0 ? (
                          <span className="text-green-600">{formatCurrency(entry.credit)}</span>
                        ) : (
                          <span className="text-neutral-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-right font-bold text-neutral-900 whitespace-nowrap">
                        {formatCurrency(entry.balance)}
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-600 whitespace-nowrap text-center">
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

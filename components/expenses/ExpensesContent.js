'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Eye, Trash2, Receipt, Edit2, DollarSign } from 'lucide-react';
import AddExpenseModal from './AddExpenseModal';
import ViewExpenseModal from './ViewExpenseModal';
import DeleteExpenseModal from './DeleteExpenseModal';
import SearchableSelect from '@/components/SearchableSelect';

// Cache keys for sessionStorage
const CACHE_KEYS = {
  EXPENSES: 'cached_expenses_page',
  CATEGORIES: 'cached_expense_categories',
  EMPLOYEES: 'cached_employees',
  CACHE_TIME: 'expenses_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function ExpensesContent() {
  const [expenses, setExpenses] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [employees, setEmployees] = useState([]);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [editingExpense, setEditingExpense] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7;

  // Load cached data immediately for faster initial render
  const loadCachedData = () => {
    try {
      const cachedExpenses = sessionStorage.getItem(CACHE_KEYS.EXPENSES);
      const cachedCategories = sessionStorage.getItem(CACHE_KEYS.CATEGORIES);
      const cachedEmployees = sessionStorage.getItem(CACHE_KEYS.EMPLOYEES);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);

      const isCacheValid = cacheTime && (Date.now() - parseInt(cacheTime)) < CACHE_DURATION;

      if (isCacheValid && cachedExpenses) {
        const exps = JSON.parse(cachedExpenses);
        setExpenses(exps);
        setFilteredExpenses(exps);
        if (cachedCategories) setCategories(JSON.parse(cachedCategories));
        if (cachedEmployees) setEmployees(JSON.parse(cachedEmployees));
        return true;
      }
      return false;
    } catch (e) {
      console.log('Cache load error:', e);
      return false;
    }
  };

  // Fetch expenses
  const fetchExpenses = async () => {
    try {
      let url = '/api/expenses';
      const params = new URLSearchParams();
      if (filterCategory) params.append('category_id', filterCategory);
      if (filterEmployee) params.append('employee_id', filterEmployee);
      if (dateFrom) params.append('date_from', dateFrom);
      if (dateTo) params.append('date_to', dateTo);
      if (params.toString()) url += `?${params.toString()}`;

      const response = await fetch(url, { priority: 'high', cache: 'no-store' });
      if (!response.ok) {
        throw new Error('Failed to fetch expenses');
      }

      const data = await response.json();
      const exps = data.expenses || [];
      setExpenses(exps);
      setFilteredExpenses(exps);

      // Cache the data
      try {
        sessionStorage.setItem(CACHE_KEYS.EXPENSES, JSON.stringify(exps));
        sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
      } catch (e) {}
    } catch (error) {
      console.error('Failed to fetch expenses:', error);
    }
  };

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/expense-categories', { priority: 'high', cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        const cats = data.categories || [];
        setCategories(cats);
        try {
          sessionStorage.setItem(CACHE_KEYS.CATEGORIES, JSON.stringify(cats));
        } catch (e) {}
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  // Fetch employees
  const fetchEmployees = async () => {
    try {
      const response = await fetch('/api/employees', { priority: 'high', cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        const emps = data.employees || [];
        setEmployees(emps);
        try {
          sessionStorage.setItem(CACHE_KEYS.EMPLOYEES, JSON.stringify(emps));
        } catch (e) {}
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  useEffect(() => {
    const hasCachedData = loadCachedData();
    if (!hasCachedData) {
      fetchExpenses();
      fetchCategories();
      fetchEmployees();
    } else {
      // Refresh in background
      fetchExpenses();
      fetchCategories();
      fetchEmployees();
    }
  }, []);

  // Apply filters when API filters change
  useEffect(() => {
    fetchExpenses();
  }, [filterCategory, filterEmployee, dateFrom, dateTo]);

  // Apply client-side search filter
  useEffect(() => {
    let filtered = [...expenses];

    if (searchQuery) {
      filtered = filtered.filter(expense =>
        expense.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        expense.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        expense.transaction_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        expense.expense_categories?.name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredExpenses(filtered);
    setCurrentPage(1);
  }, [searchQuery, expenses]);

  // Calculate stats with memoization
  const { totalExpenses, totalAmount, paidAmount, pendingAmount } = useMemo(() => {
    const total = expenses.length;
    const totalAmt = expenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

    // Calculate paid amount based on status (only fully paid expenses)
    const paidAmt = expenses
      .filter(e => e.status === 'paid')
      .reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);

    // Pending amount is total minus paid (includes partial payments)
    const pendingAmt = totalAmt - paidAmt;

    return {
      totalExpenses: total,
      totalAmount: totalAmt,
      paidAmount: paidAmt,
      pendingAmount: pendingAmt
    };
  }, [expenses]);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Get payment status badge
  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { color: 'bg-yellow-100 text-yellow-700', label: 'Pending' },
      paid: { color: 'bg-green-100 text-green-700', label: 'Paid' },
      partial: { color: 'bg-orange-100 text-orange-700', label: 'Partial' },
      direct: { color: 'bg-blue-100 text-blue-700', label: 'Direct Payment' }
    };

    const config = statusConfig[status] || statusConfig['pending'];

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  // Modal handlers
  const handleAddClick = () => {
    setEditingExpense(null);
    setShowAddModal(true);
  };

  const handleViewClick = (expense) => {
    setSelectedExpense(expense);
    setShowViewModal(true);
  };

  const handleEditClick = (expense) => {
    // Open modal immediately with existing data for instant feel
    setEditingExpense(expense);
    setShowAddModal(true);
  };

  const handleDeleteClick = (expense) => {
    setSelectedExpense(expense);
    setShowDeleteModal(true);
  };

  const handleSuccess = async () => {
    // Fetch updated data in background without waiting
    fetchExpenses();
    fetchCategories();
    fetchEmployees();
  };

  const handleDeleteSuccess = async () => {
    // Optimistically remove from UI immediately
    if (selectedExpense) {
      setExpenses(prev => prev.filter(e => e.id !== selectedExpense.id));
      setFilteredExpenses(prev => prev.filter(e => e.id !== selectedExpense.id));
    }
    // Fetch fresh data in background
    fetchExpenses();
  };

  const handleCategoryAdded = () => {
    fetchCategories();
  };

  // Pagination with memoization
  const { totalPages, currentExpenses, startIndex, endIndex } = useMemo(() => {
    const pages = Math.ceil(filteredExpenses.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const current = filteredExpenses.slice(start, end);
    return { totalPages: pages, currentExpenses: current, startIndex: start, endIndex: end };
  }, [filteredExpenses, currentPage, itemsPerPage]);

  return (
    <div className="space-y-3 md:space-y-4" style={{ overflow: 'visible' }}>
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
              Expenses
            </h1>
            <p className="text-sm text-neutral-500 mt-1">
              Manage company expenses and transactions
            </p>
          </div>
          <button
            onClick={handleAddClick}
            className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016970] transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Expenses</p>
                <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">
                  {totalExpenses}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <Receipt className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Paid Expense</p>
                <p className="text-lg md:text-xl font-bold text-black mt-1">
                  {formatCurrency(paidAmount)}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Pending Expense</p>
                <p className="text-lg md:text-xl font-bold text-black mt-1">
                  {formatCurrency(pendingAmount)}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral-600 font-medium">Total Amount</p>
                <p className="text-lg md:text-xl font-bold text-black mt-1">
                  {formatCurrency(totalAmount)}
                </p>
              </div>
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
                <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-neutral-200 p-4 relative" style={{ overflow: 'visible' }}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {/* Search */}
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Search by title, description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>

            {/* Category Filter */}
            <SearchableSelect
              name="filterCategory"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              options={[
                { value: '', label: 'All Categories' },
                ...categories.map(cat => ({ value: cat.id, label: cat.name }))
              ]}
              placeholder="All Categories"
            />

            {/* Employee Filter */}
            <SearchableSelect
              name="filterEmployee"
              value={filterEmployee}
              onChange={(e) => setFilterEmployee(e.target.value)}
              options={[
                { value: '', label: 'All Employees' },
                ...employees.map(emp => ({
                  value: emp.id,
                  label: `${emp.first_name} ${emp.last_name}`
                }))
              ]}
              placeholder="All Employees"
            />
          </div>

          {/* Date Range Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
            <div>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                placeholder="From Date"
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>
            <div>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                placeholder="To Date"
                className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-[#018790] focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden">
          <style jsx>{`
            .scrollbar-hide::-webkit-scrollbar {
              display: none;
            }
            .scrollbar-hide {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
          `}</style>
          <div className="overflow-x-auto scrollbar-hide" style={{ maxWidth: '100%' }}>
            <table className="min-w-full" style={{ width: 'max-content' }}>
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Title
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Category
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Employee
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Status
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700 uppercase tracking-wider whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {currentExpenses.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-4 py-8 text-center text-sm text-neutral-500">
                      No expenses found
                    </td>
                  </tr>
                ) : (
                  currentExpenses.map((expense) => (
                    <tr key={expense.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="px-4 py-3 text-sm text-neutral-600 whitespace-nowrap">
                        {formatDate(expense.expense_date)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="text-sm font-medium text-neutral-900">{expense.title}</p>
                        {expense.transaction_id && (
                          <p className="text-xs text-[#018790]">TID: {expense.transaction_id}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                          {expense.expense_categories?.name || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-red-600 text-right whitespace-nowrap">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="px-4 py-3 text-sm text-neutral-600 whitespace-nowrap">
                        {expense.employees ? `${expense.employees.first_name} ${expense.employees.last_name}` : '-'}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {getStatusBadge(expense.status || 'pending')}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleViewClick(expense)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEditClick(expense)}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteClick(expense)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-neutral-200 flex items-center justify-between">
              <p className="text-sm text-neutral-600">
                Showing {startIndex + 1} to {Math.min(endIndex, filteredExpenses.length)} of {filteredExpenses.length} entries
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 text-sm border border-neutral-200 rounded hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 text-sm border border-neutral-200 rounded hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

      {/* Modals */}
      <AddExpenseModal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingExpense(null);
        }}
        onSuccess={handleSuccess}
        onCategoryAdded={handleCategoryAdded}
        editExpense={editingExpense}
        categories={categories}
        employees={employees}
      />

      <ViewExpenseModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        expense={selectedExpense}
        onEdit={handleEditClick}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        getStatusBadge={getStatusBadge}
      />

      <DeleteExpenseModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onSuccess={handleDeleteSuccess}
        expense={selectedExpense}
        formatCurrency={formatCurrency}
      />
    </div>
  );
}

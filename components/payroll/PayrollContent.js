'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Plus, Edit2, Trash2, Eye, Search, ChevronLeft, ChevronRight,
  ChevronDown, DollarSign, Users, Clock, Calendar, CreditCard,
  Download, RefreshCw, CheckCircle, AlertCircle, Banknote
} from 'lucide-react';
import AddPayrollModal from './AddPayrollModal';
import EditPayrollModal from './EditPayrollModal';
import ViewPayrollModal from './ViewPayrollModal';
import DeletePayrollModal from './DeletePayrollModal';
import ProcessPaymentModal from './ProcessPaymentModal';
import GeneratePayrollModal from './GeneratePayrollModal';
import { TableLoadingSpinner } from '@/components/ui/LoadingSpinner';

// Cache keys for sessionStorage
const CACHE_KEYS = {
  PAYROLL: 'cached_payroll_page',
  EMPLOYEES: 'cached_payroll_employees',
  CACHE_TIME: 'payroll_cache_time'
};

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export default function PayrollContent({ session }) {
  const [payroll, setPayroll] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState(new Date().getFullYear().toString());
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState(null);

  // Dropdown states
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);

  const months = [
    { value: '1', label: 'January' },
    { value: '2', label: 'February' },
    { value: '3', label: 'March' },
    { value: '4', label: 'April' },
    { value: '5', label: 'May' },
    { value: '6', label: 'June' },
    { value: '7', label: 'July' },
    { value: '8', label: 'August' },
    { value: '9', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' }
  ];

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => (currentYear - 2 + i).toString());

  const paymentStatuses = [
    { value: 'pending', label: 'Pending' },
    { value: 'paid', label: 'Paid' }
  ];

  // Load cached data immediately for faster initial render
  const loadCachedData = () => {
    try {
      const cachedPayroll = sessionStorage.getItem(CACHE_KEYS.PAYROLL);
      const cachedEmployees = sessionStorage.getItem(CACHE_KEYS.EMPLOYEES);
      const cacheTime = sessionStorage.getItem(CACHE_KEYS.CACHE_TIME);

      const isCacheValid = cacheTime && (Date.now() - parseInt(cacheTime)) < CACHE_DURATION;

      if (isCacheValid && cachedPayroll) {
        setPayroll(JSON.parse(cachedPayroll));
        setLoading(false);
      }
      if (cachedEmployees) setEmployees(JSON.parse(cachedEmployees));
    } catch (e) {
      console.log('Cache load error:', e);
    }
  };

  useEffect(() => {
    loadCachedData();
    fetchAllData();
  }, []);

  // Fetch all data in parallel for faster loading
  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [payrollRes, employeesRes] = await Promise.all([
        fetch('/api/payroll', { priority: 'high', cache: 'no-store' }),
        fetch('/api/employees', { priority: 'high', cache: 'no-store' })
      ]);

      const [payrollData, employeesData] = await Promise.all([
        payrollRes.ok ? payrollRes.json() : { payroll: [] },
        employeesRes.ok ? employeesRes.json() : { employees: [] }
      ]);

      const pays = payrollData.payroll || [];
      const emps = employeesData.employees || [];

      setPayroll(pays);
      setEmployees(emps);

      // Cache the data
      try {
        sessionStorage.setItem(CACHE_KEYS.PAYROLL, JSON.stringify(pays));
        sessionStorage.setItem(CACHE_KEYS.EMPLOYEES, JSON.stringify(emps));
        sessionStorage.setItem(CACHE_KEYS.CACHE_TIME, Date.now().toString());
      } catch (e) {}
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPayroll = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await fetch('/api/payroll', { priority: 'high', cache: 'no-store' });
      const data = await response.json();

      if (response.ok) {
        setPayroll(data.payroll || []);
      } else {
        console.error('Failed to fetch payroll:', data.error);
      }
    } catch (error) {
      console.error('Error fetching payroll:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await fetch('/api/employees');
      const data = await response.json();

      if (response.ok) {
        setEmployees(data.employees || []);
      } else {
        console.error('Failed to fetch employees:', data.error);
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  // Filter payroll
  const filteredPayroll = payroll.filter(record => {
    const employeeName = record.employees
      ? `${record.employees.first_name} ${record.employees.last_name}`.toLowerCase()
      : '';
    const employeeId = record.employees?.employee_id?.toLowerCase() || '';

    const matchesSearch =
      employeeName.includes(searchTerm.toLowerCase()) ||
      employeeId.includes(searchTerm.toLowerCase());

    const matchesMonth = !filterMonth || record.month === parseInt(filterMonth);
    const matchesYear = !filterYear || record.year === parseInt(filterYear);
    const matchesStatus = !filterStatus || record.status === filterStatus;

    return matchesSearch && matchesMonth && matchesYear && matchesStatus;
  });

  // Calculate stats - memoized for performance
  const { totalPayroll, paidPayroll, pendingPayroll, totalEmployees } = useMemo(() => {
    return {
      totalPayroll: filteredPayroll.reduce((sum, record) => sum + (parseFloat(record.net_salary) || 0), 0),
      paidPayroll: filteredPayroll
        .filter(r => r.status === 'paid')
        .reduce((sum, record) => sum + (parseFloat(record.net_salary) || 0), 0),
      pendingPayroll: filteredPayroll
        .filter(r => r.status === 'pending')
        .reduce((sum, record) => sum + (parseFloat(record.net_salary) || 0), 0),
      totalEmployees: new Set(filteredPayroll.map(r => r.employee_id)).size
    };
  }, [filteredPayroll]);

  // Pagination - memoized for performance
  const { totalPages, currentPayroll, startIndex } = useMemo(() => {
    const indexOfLastItem = currentPage * entriesPerPage;
    const indexOfFirstItem = indexOfLastItem - entriesPerPage;
    const current = filteredPayroll.slice(indexOfFirstItem, indexOfLastItem);
    const pages = Math.ceil(filteredPayroll.length / entriesPerPage);
    return { totalPages: pages, currentPayroll: current, startIndex: indexOfFirstItem };
  }, [filteredPayroll, currentPage, entriesPerPage]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterMonth, filterYear, filterStatus, entriesPerPage]);

  const handleAddPayroll = () => {
    setShowAddModal(true);
    document.body.style.overflow = 'hidden';
  };

  const handleEditPayroll = (record) => {
    setSelectedPayroll(record);
    setShowEditModal(true);
    document.body.style.overflow = 'hidden';
  };

  const handleViewPayroll = (record) => {
    setSelectedPayroll(record);
    setShowViewModal(true);
    document.body.style.overflow = 'hidden';
  };

  const handleDeletePayroll = (record) => {
    setSelectedPayroll(record);
    setShowDeleteModal(true);
    document.body.style.overflow = 'hidden';
  };

  const handleProcessPayment = (record) => {
    setSelectedPayroll(record);
    setShowPaymentModal(true);
    document.body.style.overflow = 'hidden';
  };

  const handleGeneratePayroll = () => {
    setShowGenerateModal(true);
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    setShowAddModal(false);
    setShowEditModal(false);
    setShowViewModal(false);
    setShowDeleteModal(false);
    setShowPaymentModal(false);
    setShowGenerateModal(false);
    setSelectedPayroll(null);
    document.body.style.overflow = 'unset';
  };

  const handlePayrollAdded = () => {
    fetchPayroll(false); // Don't show loading spinner when refreshing after add
    closeModal();
  };

  const handlePayrollUpdated = () => {
    fetchPayroll(false); // Don't show loading spinner when refreshing after update
    closeModal();
  };

  const handlePayrollDeleted = async () => {
    await fetchPayroll(false); // Don't show loading spinner when refreshing after delete
    closeModal();
  };

  const handlePaymentProcessed = () => {
    fetchPayroll(false); // Don't show loading spinner when refreshing after payment
    closeModal();
  };

  const handlePayrollGenerated = () => {
    fetchPayroll(false); // Don't show loading spinner when refreshing after generate
    closeModal();
  };

  // Click outside handler for dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.dropdown-container')) {
        setShowMonthDropdown(false);
        setShowYearDropdown(false);
        setShowStatusDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  // Get status badge color
  const getStatusColor = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-700';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  // Get month name
  const getMonthName = (monthNum) => {
    const month = months.find(m => m.value === monthNum.toString());
    return month ? month.label : monthNum;
  };

  return (
    <div className="space-y-3 md:space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
            Payroll Management
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Manage employee salaries and payroll processing
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleGeneratePayroll}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-[#018790] text-[#018790] rounded-lg hover:bg-[#E6F7F7] transition-colors text-sm font-medium"
          >
            <RefreshCw className="w-4 h-4" />
            Generate Payroll
          </button>
          <button
            onClick={handleAddPayroll}
            className="flex items-center gap-2 px-4 py-2 bg-[#018790] text-white rounded-lg hover:bg-[#016b73] transition-colors text-sm font-medium shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Payroll
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Total Payroll</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{formatCurrency(totalPayroll)}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Paid Amount</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{formatCurrency(paidPayroll)}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Pending</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{formatCurrency(pendingPayroll)}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <AlertCircle className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Employees</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{totalEmployees}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <Users className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 p-4">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Search by employee name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#018790] focus:border-transparent"
            />
          </div>

          {/* Month Filter */}
          <div className="relative dropdown-container">
            <button
              onClick={() => {
                setShowMonthDropdown(!showMonthDropdown);
                setShowYearDropdown(false);
                setShowStatusDropdown(false);
              }}
              className="w-full md:w-36 text-xs border border-neutral-200 rounded-lg px-2 py-1.5 bg-white text-left flex items-center justify-between hover:border-neutral-300 transition-colors"
            >
              <span className={filterMonth ? 'text-neutral-900' : 'text-neutral-500'}>
                {filterMonth ? getMonthName(filterMonth) : 'Select Month'}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${showMonthDropdown ? 'rotate-180' : ''}`} />
            </button>
            {showMonthDropdown && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg max-h-64 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                {months.map((month) => (
                  <button
                    key={month.value}
                    onClick={() => {
                      setFilterMonth(month.value);
                      setShowMonthDropdown(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-neutral-50 text-neutral-700"
                  >
                    {month.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Year Filter */}
          <div className="relative dropdown-container">
            <button
              onClick={() => {
                setShowYearDropdown(!showYearDropdown);
                setShowMonthDropdown(false);
                setShowStatusDropdown(false);
              }}
              className="w-full md:w-28 text-xs border border-neutral-200 rounded-lg px-2 py-1.5 bg-white text-left flex items-center justify-between hover:border-neutral-300 transition-colors"
            >
              <span className={filterYear ? 'text-neutral-900' : 'text-neutral-500'}>
                {filterYear || 'Select Year'}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${showYearDropdown ? 'rotate-180' : ''}`} />
            </button>
            {showYearDropdown && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg max-h-64 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                {years.map((year) => (
                  <button
                    key={year}
                    onClick={() => {
                      setFilterYear(year);
                      setShowYearDropdown(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-neutral-50 text-neutral-700"
                  >
                    {year}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Status Filter */}
          <div className="relative dropdown-container">
            <button
              onClick={() => {
                setShowStatusDropdown(!showStatusDropdown);
                setShowMonthDropdown(false);
                setShowYearDropdown(false);
              }}
              className="w-full md:w-32 text-xs border border-neutral-200 rounded-lg px-2 py-1.5 bg-white text-left flex items-center justify-between hover:border-neutral-300 transition-colors"
            >
              <span className={filterStatus ? 'text-neutral-900' : 'text-neutral-500'}>
                {filterStatus ? paymentStatuses.find(s => s.value === filterStatus)?.label : 'Select Status'}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${showStatusDropdown ? 'rotate-180' : ''}`} />
            </button>
            {showStatusDropdown && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-neutral-200 rounded-lg shadow-lg max-h-64 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                {paymentStatuses.map((status) => (
                  <button
                    key={status.value}
                    onClick={() => {
                      setFilterStatus(status.value);
                      setShowStatusDropdown(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-neutral-50 text-neutral-700"
                  >
                    {status.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-neutral-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">#</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">Employee</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">Base Salary</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">Net Salary</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">Period</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">Present Days</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-700">Status</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-700">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {loading ? (
                <TableLoadingSpinner colSpan={8} />
              ) : currentPayroll.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-sm text-neutral-500">
                    No payroll records found
                  </td>
                </tr>
              ) : (
                currentPayroll.map((record, index) => (
                  <tr key={record.id} className="hover:bg-neutral-50 transition-colors group">
                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {startIndex + index + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-neutral-900">
                          {record.employees ? `${record.employees.first_name} ${record.employees.last_name}` : 'Unknown'}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {record.employees?.employee_id || '-'}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {formatCurrency(record.base_salary)}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-neutral-900">
                      {formatCurrency(record.net_salary)}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {getMonthName(record.month)} {record.year}
                    </td>
                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {record.present_days || '-'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${getStatusColor(record.status)}`}>
                        {record.status === 'paid' ? 'Paid' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleViewPayroll(record)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {record.status !== 'paid' && (
                          <>
                            <button
                              onClick={() => handleEditPayroll(record)}
                              className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleProcessPayment(record)}
                              className="p-1.5 text-[#018790] hover:bg-[#E6F7F7] rounded-lg transition-colors"
                              title="Process Payment"
                            >
                              <Banknote className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeletePayroll(record)}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredPayroll.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-neutral-200 bg-neutral-50">
            <div className="flex items-center gap-2 text-sm text-neutral-600">
              <span>Show</span>
              <select
                value={entriesPerPage}
                onChange={(e) => setEntriesPerPage(Number(e.target.value))}
                className="border border-neutral-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-[#018790]"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
              <span>entries</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-1 rounded hover:bg-neutral-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <span className="text-sm text-neutral-600">
                Page {currentPage} of {totalPages}
              </span>

              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-1 rounded hover:bg-neutral-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <AddPayrollModal
        isOpen={showAddModal}
        onClose={closeModal}
        onPayrollAdded={handlePayrollAdded}
        employees={employees}
      />

      <EditPayrollModal
        isOpen={showEditModal}
        payroll={selectedPayroll}
        onClose={closeModal}
        onPayrollUpdated={handlePayrollUpdated}
      />

      <ViewPayrollModal
        isOpen={showViewModal}
        payroll={selectedPayroll}
        onClose={closeModal}
      />

      <DeletePayrollModal
        isOpen={showDeleteModal}
        payroll={selectedPayroll}
        onClose={closeModal}
        onPayrollDeleted={handlePayrollDeleted}
      />

      <ProcessPaymentModal
        isOpen={showPaymentModal}
        payroll={selectedPayroll}
        onClose={closeModal}
        onPaymentProcessed={handlePaymentProcessed}
      />

      <GeneratePayrollModal
        isOpen={showGenerateModal}
        onClose={closeModal}
        onPayrollGenerated={handlePayrollGenerated}
      />
    </div>
  );
}

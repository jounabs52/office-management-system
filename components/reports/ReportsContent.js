'use client';

import { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Building2,
  Briefcase,
  PieChart,
  BarChart3,
  Calendar,
  RefreshCw,
  Wallet,
  CreditCard,
  Receipt,
  AlertCircle
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

const CURRENCY_SYMBOLS = {
  'PKR': 'Rs',
  'USD': '$',
  'EUR': '€',
  'GBP': '£',
  'INR': '₹',
  'AED': 'د.إ',
  'SAR': 'ر.س',
  'CAD': 'C$',
  'AUD': 'A$',
  'JPY': '¥',
  'CNY': '¥',
};

export default function ReportsContent() {
  const [reportData, setReportData] = useState(null);
  const [error, setError] = useState('');
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [currency, setCurrency] = useState('PKR');
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    // Fetch company settings and report data in parallel
    Promise.all([
      fetchCompanySettings(),
      fetchReportData()
    ]);
  }, []);

  useEffect(() => {
    fetchReportData();
  }, [selectedYear]);

  const fetchCompanySettings = async () => {
    try {
      const response = await fetch('/api/company');
      if (response.ok) {
        const data = await response.json();
        if (data.company?.currency) {
          setCurrency(data.company.currency);
        }
      }
    } catch (error) {
      console.error('Error fetching company settings:', error);
    }
  };

  const fetchReportData = async () => {
    setError('');
    try {
      const response = await fetch(`/api/reports?year=${selectedYear}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch report data');
      }

      setReportData(data);
    } catch (error) {
      console.error('Error fetching report data:', error);
      setError(error.message || 'Failed to load report data');
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchReportData();
    setIsRefreshing(false);
  };

  const getCurrencySymbol = () => {
    return CURRENCY_SYMBOLS[currency] || 'Rs';
  };

  const formatCurrency = (amount) => {
    const symbol = getCurrencySymbol();
    const formattedNumber = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
    return `${symbol} ${formattedNumber}`;
  };

  const getYearOptions = () => {
    const years = [];
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 5; i <= currentYear + 1; i++) {
      years.push(i);
    }
    return years;
  };

  if (error && !reportData) {
    return (
      <div className="space-y-3 md:space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
              Reports & Analytics
            </h1>
          </div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <p className="text-red-600 font-medium">{error}</p>
          <button
            onClick={fetchReportData}
            className="mt-4 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const { summary, employees, projects, monthlyData, incomeByCategory, expenseByCategory, payrollByDepartment, expenseStatus, payrollStatus } = reportData || {};

  // Prepare chart data for income and expense trends (like dashboard)
  const incomeChartData = monthlyData?.map(month => ({
    name: month.monthName?.substring(0, 3),
    income: month.income || 0
  })) || [];

  const expenseChartData = monthlyData?.map(month => ({
    name: month.monthName?.substring(0, 3),
    expense: month.expense || 0
  })) || [];

  return (
    <div className="space-y-4 md:space-y-6 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-900">
            Reports & Analytics
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Financial insights and business performance
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white rounded-lg border border-neutral-200 px-3 py-2">
            <Calendar className="w-4 h-4 text-neutral-500" />
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="bg-transparent border-0 focus:ring-0 text-sm font-medium text-neutral-700 cursor-pointer"
            >
              {getYearOptions().map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-2 bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 transition-colors disabled:opacity-50"
            title="Refresh data"
          >
            <RefreshCw className={`w-4 h-4 text-neutral-600 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Summary Cards - Row 1: Financial Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        {/* Total Income */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Total Revenue</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{formatCurrency(summary?.totalIncome)}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Total Expenses */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Total Expenses</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{formatCurrency(summary?.totalExpense)}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <TrendingDown className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Total Payroll */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Payroll</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{formatCurrency(summary?.totalPayroll)}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <CreditCard className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Net Profit */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">{summary?.netProfit >= 0 ? 'Profit' : 'Loss'}</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{formatCurrency(Math.abs(summary?.netProfit || 0))}</p>
            </div>
            <div className={`w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center shadow-sm ${summary?.netProfit >= 0 ? 'bg-[#018790]' : 'bg-[#018790]'}`}>
              <Wallet className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards - Row 2: Business Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">

        {/* Active Employees */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Active Employees</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{employees?.active || 0}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <Users className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Departments */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Departments</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{reportData?.departments?.total || 0}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <Building2 className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Active Projects */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Active Projects</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{projects?.active || 0}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <Briefcase className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Avg. Salary */}
        <div className="bg-[#E6F7F7] rounded-xl border border-neutral-200 p-4 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-neutral-600 font-medium">Avg. Salary</p>
              <p className="text-xl md:text-2xl font-bold text-neutral-900 mt-1">{formatCurrency(employees?.averageSalary)}</p>
            </div>
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#018790] flex items-center justify-center shadow-sm">
              <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Income & Expense Charts - Dashboard Style */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Income Chart */}
        <div className="bg-white rounded-xl shadow-md p-4 border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Income Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={incomeChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#6b7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  fontSize: '12px'
                }}
                formatter={(value) => `${getCurrencySymbol()} ${value.toLocaleString('en-PK')}`}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line
                type="monotone"
                dataKey="income"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ fill: '#10b981', r: 4 }}
                activeDot={{ r: 6 }}
                name={`Income (${currency})`}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Expense Chart */}
        <div className="bg-white rounded-xl shadow-md p-4 border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Expense Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={expenseChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#6b7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6b7280" style={{ fontSize: '12px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  fontSize: '12px'
                }}
                formatter={(value) => `${getCurrencySymbol()} ${value.toLocaleString('en-PK')}`}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line
                type="monotone"
                dataKey="expense"
                stroke="#ef4444"
                strokeWidth={2}
                dot={{ fill: '#ef4444', r: 4 }}
                activeDot={{ r: 6 }}
                name={`Expense (${currency})`}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly Summary Table */}
      <div className="bg-white rounded-xl border border-neutral-200 p-6 overflow-hidden">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-neutral-900">Monthly Financial Summary</h2>
          <p className="text-sm text-neutral-500 mt-1">Detailed breakdown for {selectedYear}</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-200">
                <th className="py-3 text-left font-medium text-neutral-600">Month</th>
                <th className="py-3 text-right font-medium text-green-600">Income</th>
                <th className="py-3 text-right font-medium text-red-600">Expenses</th>
                <th className="py-3 text-right font-medium text-blue-600">Payroll</th>
                <th className="py-3 text-right font-medium text-neutral-600">Net</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData?.map((month) => (
                <tr key={month.month} className="border-t border-neutral-100">
                  <td className="py-2 font-medium text-neutral-900">{month.monthName}</td>
                  <td className="py-2 text-right text-green-600">{formatCurrency(month.income)}</td>
                  <td className="py-2 text-right text-red-600">{formatCurrency(month.expense)}</td>
                  <td className="py-2 text-right text-blue-600">{formatCurrency(month.paidPayroll)}</td>
                  <td className={`py-2 text-right font-medium ${month.netProfit >= 0 ? 'text-[#018790]' : 'text-orange-600'}`}>
                    {month.netProfit >= 0 ? '+' : ''}{formatCurrency(month.netProfit)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-neutral-200 font-bold">
                <td className="py-3 text-neutral-900">Total</td>
                <td className="py-3 text-right text-green-600">{formatCurrency(summary?.totalIncome)}</td>
                <td className="py-3 text-right text-red-600">{formatCurrency(summary?.totalExpense)}</td>
                <td className="py-3 text-right text-blue-600">{formatCurrency(summary?.totalPaidPayroll)}</td>
                <td className={`py-3 text-right ${summary?.netProfit >= 0 ? 'text-[#018790]' : 'text-orange-600'}`}>
                  {summary?.netProfit >= 0 ? '+' : ''}{formatCurrency(summary?.netProfit)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Category Breakdown - Compact */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Income by Category */}
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center">
              <PieChart className="w-4 h-4 text-green-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-900">Income by Category</h2>
              <p className="text-xs text-neutral-500">Revenue breakdown</p>
            </div>
          </div>

          {incomeByCategory && incomeByCategory.length > 0 ? (
            <div className="space-y-2">
              {incomeByCategory.map((category, index) => {
                const colors = ['bg-green-500', 'bg-emerald-500', 'bg-teal-500', 'bg-cyan-500', 'bg-green-400'];
                return (
                  <div key={category.name}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-neutral-700">{category.name}</span>
                      <div className="text-right">
                        <span className="text-xs font-bold text-neutral-900">{formatCurrency(category.total)}</span>
                        <span className="text-xs text-neutral-400 ml-1">({category.percentage}%)</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${colors[index % colors.length]}`}
                        style={{ width: `${category.percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-4 text-neutral-500">
              <Receipt className="w-8 h-8 mx-auto mb-2 text-neutral-300" />
              <p className="text-xs">No income data for this period</p>
            </div>
          )}
        </div>

        {/* Expense by Category */}
        <div className="bg-white rounded-xl border border-neutral-200 p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
              <PieChart className="w-4 h-4 text-red-600" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-neutral-900">Expense by Category</h2>
              <p className="text-xs text-neutral-500">Spending breakdown</p>
            </div>
          </div>

          {expenseByCategory && expenseByCategory.length > 0 ? (
            <div className="space-y-2">
              {expenseByCategory.map((category, index) => {
                const colors = ['bg-red-500', 'bg-rose-500', 'bg-pink-500', 'bg-orange-500', 'bg-red-400'];
                return (
                  <div key={category.name}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-neutral-700">{category.name}</span>
                      <div className="text-right">
                        <span className="text-xs font-bold text-neutral-900">{formatCurrency(category.total)}</span>
                        <span className="text-xs text-neutral-400 ml-1">({category.percentage}%)</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${colors[index % colors.length]}`}
                        style={{ width: `${category.percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-4 text-neutral-500">
              <Receipt className="w-8 h-8 mx-auto mb-2 text-neutral-300" />
              <p className="text-xs">No expense data for this period</p>
            </div>
          )}
        </div>
      </div>

      {/* Payroll by Department - Compact */}
      <div className="bg-white rounded-xl border border-neutral-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
            <BarChart3 className="w-4 h-4 text-blue-600" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900">Payroll by Department</h2>
            <p className="text-xs text-neutral-500">Salary distribution across departments</p>
          </div>
        </div>

        {payrollByDepartment && payrollByDepartment.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {payrollByDepartment.map((dept) => (
              <div key={dept.name} className="bg-neutral-50 rounded-lg p-3">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-xs font-semibold text-neutral-900 truncate">{dept.name}</h3>
                  <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">
                    {dept.count}
                  </span>
                </div>
                <p className="text-sm font-bold text-neutral-900 mb-1">{formatCurrency(dept.total)}</p>
                <div className="flex items-center gap-2 text-[10px]">
                  <span className="text-green-600">Paid: {formatCurrency(dept.paid)}</span>
                  <span className="text-yellow-600">Pend: {formatCurrency(dept.pending)}</span>
                </div>
                <div className="mt-2 h-1.5 bg-neutral-200 rounded-full overflow-hidden flex">
                  <div
                    className="bg-green-500 h-full"
                    style={{ width: `${dept.total > 0 ? (dept.paid / dept.total) * 100 : 0}%` }}
                  />
                  <div
                    className="bg-yellow-500 h-full"
                    style={{ width: `${dept.total > 0 ? (dept.pending / dept.total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-4 text-neutral-500">
            <Building2 className="w-8 h-8 mx-auto mb-2 text-neutral-300" />
            <p className="text-xs">No payroll data for this period</p>
          </div>
        )}
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense Status */}
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <h2 className="text-lg font-bold text-neutral-900 mb-4">Expense Status</h2>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-[#E6F7F7] rounded-xl border border-neutral-200 shadow-sm hover:shadow-md transition-shadow">
              <p className="text-2xl font-bold text-neutral-900">{expenseStatus?.paid?.count || 0}</p>
              <p className="text-sm text-neutral-600 font-medium">Paid</p>
              <p className="text-xs text-neutral-600 mt-1">{formatCurrency(expenseStatus?.paid?.total)}</p>
            </div>
            <div className="text-center p-4 bg-[#E6F7F7] rounded-xl border border-neutral-200 shadow-sm hover:shadow-md transition-shadow">
              <p className="text-2xl font-bold text-neutral-900">{expenseStatus?.pending?.count || 0}</p>
              <p className="text-sm text-neutral-600 font-medium">Pending</p>
              <p className="text-xs text-neutral-600 mt-1">{formatCurrency(expenseStatus?.pending?.total)}</p>
            </div>
            <div className="text-center p-4 bg-[#E6F7F7] rounded-xl border border-neutral-200 shadow-sm hover:shadow-md transition-shadow">
              <p className="text-2xl font-bold text-neutral-900">{expenseStatus?.overdue?.count || 0}</p>
              <p className="text-sm text-neutral-600 font-medium">Overdue</p>
              <p className="text-xs text-neutral-600 mt-1">{formatCurrency(expenseStatus?.overdue?.total)}</p>
            </div>
          </div>
        </div>

        {/* Payroll Status */}
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <h2 className="text-lg font-bold text-neutral-900 mb-4">Payroll Status</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-[#E6F7F7] rounded-xl border border-neutral-200 shadow-sm hover:shadow-md transition-shadow">
              <p className="text-2xl font-bold text-neutral-900">{payrollStatus?.paid?.count || 0}</p>
              <p className="text-sm text-neutral-600 font-medium">Paid</p>
              <p className="text-xs text-neutral-600 mt-1">{formatCurrency(payrollStatus?.paid?.total)}</p>
            </div>
            <div className="text-center p-4 bg-[#E6F7F7] rounded-xl border border-neutral-200 shadow-sm hover:shadow-md transition-shadow">
              <p className="text-2xl font-bold text-neutral-900">{payrollStatus?.pending?.count || 0}</p>
              <p className="text-sm text-neutral-600 font-medium">Pending</p>
              <p className="text-xs text-neutral-600 mt-1">{formatCurrency(payrollStatus?.pending?.total)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Year-to-Date Summary */}
      <div className="bg-gradient-to-r from-[#018790] to-[#016b73] rounded-xl p-6 text-white">
        <h2 className="text-lg font-bold mb-4">Year-to-Date Summary ({selectedYear})</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div>
            <p className="text-white/70 text-sm">Total Revenue</p>
            <p className="text-3xl font-bold">{formatCurrency(summary?.totalIncome)}</p>
          </div>
          <div>
            <p className="text-white/70 text-sm">Total Outflow</p>
            <p className="text-3xl font-bold">{formatCurrency(summary?.totalOutflow)}</p>
          </div>
          <div>
            <p className="text-white/70 text-sm">Net {summary?.netProfit >= 0 ? 'Profit' : 'Loss'}</p>
            <p className="text-3xl font-bold">{formatCurrency(Math.abs(summary?.netProfit || 0))}</p>
          </div>
          <div>
            <p className="text-white/70 text-sm">Profit Margin</p>
            <p className="text-3xl font-bold">{summary?.profitMargin}%</p>
          </div>
        </div>
      </div>
    </div>
  );
}

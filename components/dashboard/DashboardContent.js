'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Users, CreditCard, Package, FileText, Briefcase } from 'lucide-react';

const StatCard = ({ title, value, icon: Icon, trend, trendValue, color, subtitle }) => {
  const isPositive = trendValue > 0;

  return (
    <div className="bg-white rounded-lg shadow-sm p-3 hover:shadow-md transition-shadow duration-200 border border-gray-100">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-xs font-medium text-gray-600 mb-0.5">{title}</p>
          <h3 className="text-xl font-bold text-gray-900 mb-0.5">
            Rs. {value.toLocaleString('en-PK')}
          </h3>
          {subtitle && (
            <p className="text-[10px] text-gray-500">{subtitle}</p>
          )}
          {trend && trendValue !== undefined && (
            <div className="flex items-center mt-0.5">
              {isPositive ? (
                <TrendingUp className="w-3 h-3 text-green-500 mr-0.5" />
              ) : (
                <TrendingDown className="w-3 h-3 text-red-500 mr-0.5" />
              )}
              <span className={`text-xs font-semibold ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                {Math.abs(trendValue)}%
              </span>
              <span className="text-[10px] text-gray-500 ml-0.5">vs last period</span>
            </div>
          )}
        </div>
        <div className={`p-2 rounded-lg ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
      </div>
    </div>
  );
};

const PeriodButton = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-all duration-150 ${
      active
        ? 'bg-blue-600 text-white shadow-sm'
        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
    }`}
  >
    {children}
  </button>
);

const CustomLabel = ({ cx, cy, midAngle, outerRadius, percent }) => {
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 20;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  if (percent < 0.03) return null;

  return (
    <text
      x={x}
      y={y}
      fill="#374151"
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
      className="text-[10px] font-medium"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

// Helper function to process trend data on client side
const processTrendData = (incomeResults, expenseResults, period) => {
  let incomeData = [];
  let expenseData = [];

  if (!incomeResults) incomeResults = [];
  if (!expenseResults) expenseResults = [];

  if (period === 'weekly') {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    const last7Days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      last7Days.push({
        date: date.toISOString().split('T')[0],
        name: days[date.getDay()]
      });
    }

    incomeData = last7Days.map(day => {
      const dayIncome = incomeResults.filter(item => {
        if (!item || !item.payment_date) return false;
        const itemDate = item.payment_date.split('T')[0];
        return itemDate === day.date;
      }).reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
      return { name: day.name, income: Math.round(dayIncome) };
    });

    expenseData = last7Days.map(day => {
      const dayExpense = expenseResults.filter(item => {
        if (!item || !item.expense_date) return false;
        const itemDate = item.expense_date.split('T')[0];
        return itemDate === day.date;
      }).reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
      return { name: day.name, expense: Math.round(dayExpense) };
    });

  } else if (period === 'yearly') {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = 4; i >= 0; i--) {
      years.push(currentYear - i);
    }

    incomeData = years.map(year => {
      const yearIncome = incomeResults.filter(item => {
        if (!item || !item.payment_date) return false;
        const itemYear = new Date(item.payment_date).getFullYear();
        return itemYear === year;
      }).reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
      return { name: year.toString(), income: Math.round(yearIncome) };
    });

    expenseData = years.map(year => {
      const yearExpense = expenseResults.filter(item => {
        if (!item || !item.expense_date) return false;
        const itemYear = new Date(item.expense_date).getFullYear();
        return itemYear === year;
      }).reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
      return { name: year.toString(), expense: Math.round(yearExpense) };
    });

  } else {
    // Monthly - default
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentDate = new Date();
    const last12Months = [];

    for (let i = 11; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      last12Months.push({
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        name: months[date.getMonth()]
      });
    }

    incomeData = last12Months.map(monthData => {
      const monthIncome = incomeResults.filter(item => {
        if (!item || !item.payment_date) return false;
        const itemDate = new Date(item.payment_date);
        return itemDate.getFullYear() === monthData.year &&
               itemDate.getMonth() + 1 === monthData.month;
      }).reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
      return { name: monthData.name, income: Math.round(monthIncome) };
    });

    expenseData = last12Months.map(monthData => {
      const monthExpense = expenseResults.filter(item => {
        if (!item || !item.expense_date) return false;
        const itemDate = new Date(item.expense_date);
        return itemDate.getFullYear() === monthData.year &&
               itemDate.getMonth() + 1 === monthData.month;
      }).reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
      return { name: monthData.name, expense: Math.round(monthExpense) };
    });
  }

  return { income: incomeData, expense: expenseData };
};

const Dashboard = () => {
  const [period, setPeriod] = useState('monthly');
  const [dashboardData, setDashboardData] = useState(null);
  const [rawIncomeData, setRawIncomeData] = useState([]);
  const [rawExpenseData, setRawExpenseData] = useState([]);
  const [incomeCategoryData, setIncomeCategoryData] = useState([]);
  const [expenseCategoryData, setExpenseCategoryData] = useState([]);

  // Memoize processed trend data based on period
  const { income: incomeData, expense: expenseData } = useMemo(() => {
    return processTrendData(rawIncomeData, rawExpenseData, period);
  }, [rawIncomeData, rawExpenseData, period]);

  // Fetch all data once on mount using optimized combined endpoint - instant load
  useEffect(() => {
    const loadAllData = async () => {
      try {
        // Single optimized API call with high priority and caching
        const response = await fetch('/api/dashboard/combined', {
          priority: 'high',
          cache: 'force-cache',
          next: { revalidate: 30 }
        });

        if (response.ok) {
          const data = await response.json();
          setDashboardData(data.summary);
          setRawIncomeData(data.trends.incomeRecords || []);
          setRawExpenseData(data.trends.expenseRecords || []);
          setIncomeCategoryData(data.categories.incomeCategories || []);
          setExpenseCategoryData(data.categories.expenseCategories || []);
        } else {
          throw new Error('Failed to fetch dashboard data');
        }
      } catch (error) {
        console.error('Error loading dashboard data:', error);
        setDashboardData({
          totalIncome: 0,
          totalExpense: 0,
          netProfit: 0,
          activeProjects: 0,
          totalCustomers: 0,
          pendingInvoices: 0,
          completedProjects: 0,
          hardwareSales: 0,
          incomeGrowth: 0,
          expenseGrowth: 0
        });
      }
    };

    loadAllData();
  }, []);

  // No loading state - instant render with default data
  const displayData = dashboardData || {
    totalIncome: 0,
    totalExpense: 0,
    netProfit: 0,
    activeProjects: 0,
    totalCustomers: 0,
    pendingInvoices: 0,
    completedProjects: 0,
    hardwareSales: 0,
    incomeGrowth: 0,
    expenseGrowth: 0
  };

  return (
    <>
      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pl-[1px] pr-3 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        <div className="max-w-full">
        {/* Header */}
        <div className="mb-3">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Business Dashboard</h1>
          <p className="text-sm text-gray-600">Overview of your business performance</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
          <StatCard
            title="Total Income"
            value={displayData.totalIncome}
            icon={DollarSign}
            trend={true}
            trendValue={displayData.incomeGrowth}
            color="bg-gradient-to-br from-green-500 to-green-600"
            subtitle="All revenue sources"
          />
          <StatCard
            title="Total Expenses"
            value={displayData.totalExpense}
            icon={ShoppingCart}
            trend={true}
            trendValue={displayData.expenseGrowth}
            color="bg-gradient-to-br from-red-500 to-red-600"
            subtitle="All operational costs"
          />
          <StatCard
            title="Net Profit"
            value={displayData.netProfit}
            icon={TrendingUp}
            trend={true}
            trendValue={displayData.profitGrowth || 0}
            color="bg-gradient-to-br from-blue-500 to-blue-600"
            subtitle="Income - Expenses"
          />
          <StatCard
            title="Hardware Sales"
            value={displayData.hardwareSales}
            icon={Package}
            trend={true}
            trendValue={displayData.hardwareGrowth || 0}
            color="bg-gradient-to-br from-purple-500 to-purple-600"
            subtitle="Hardware revenue"
          />
        </div>

        {/* Quick Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
          <div className="bg-white rounded-lg shadow-sm p-3 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 mb-0.5">Active Projects</p>
                <h3 className="text-xl font-bold text-gray-900">{displayData.activeProjects}</h3>
              </div>
              <Briefcase className="w-6 h-6 text-blue-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-3 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 mb-0.5">Total Customers</p>
                <h3 className="text-xl font-bold text-gray-900">{displayData.totalCustomers}</h3>
              </div>
              <Users className="w-6 h-6 text-green-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-3 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 mb-0.5">Pending Invoices</p>
                <h3 className="text-xl font-bold text-gray-900">{displayData.pendingInvoices}</h3>
              </div>
              <FileText className="w-6 h-6 text-orange-500" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-3 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 mb-0.5">Completed Projects</p>
                <h3 className="text-xl font-bold text-gray-900">{displayData.completedProjects}</h3>
              </div>
              <CreditCard className="w-6 h-6 text-purple-500" />
            </div>
          </div>
        </div>

        {/* Period Selector */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-bold text-gray-900">Income & Expense Analysis</h2>
          <div className="flex gap-2">
            <PeriodButton active={period === 'weekly'} onClick={() => setPeriod('weekly')}>
              Weekly
            </PeriodButton>
            <PeriodButton active={period === 'monthly'} onClick={() => setPeriod('monthly')}>
              Monthly
            </PeriodButton>
            <PeriodButton active={period === 'yearly'} onClick={() => setPeriod('yearly')}>
              Yearly
            </PeriodButton>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-3">
          {/* Income Chart */}
          <div className="bg-white rounded-lg shadow-sm p-3 border border-gray-100">
            <h3 className="text-base font-bold text-gray-900 mb-2">Income Trend</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={incomeData}>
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
                  formatter={(value) => `Rs. ${value.toLocaleString('en-PK')}`}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="income"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ fill: '#10b981', r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Income (PKR)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Expense Chart */}
          <div className="bg-white rounded-lg shadow-sm p-3 border border-gray-100">
            <h3 className="text-base font-bold text-gray-900 mb-2">Expense Trend</h3>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={expenseData}>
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
                  formatter={(value) => `Rs. ${value.toLocaleString('en-PK')}`}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="expense"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ fill: '#ef4444', r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Expense (PKR)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Income Categories */}
          <div className="bg-white rounded-lg shadow-sm p-3 border border-gray-100">
            <h3 className="text-base font-bold text-gray-900 mb-2">Income by Category</h3>
            {incomeCategoryData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={incomeCategoryData}
                      cx="50%"
                      cy="50%"
                      labelLine={true}
                      label={CustomLabel}
                      outerRadius={75}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {incomeCategoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => `Rs. ${value.toLocaleString('en-PK')}`}
                      contentStyle={{ fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 space-y-1 max-h-40 overflow-y-auto pr-2 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                  {incomeCategoryData.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-xs py-0.5">
                      <div className="flex items-center min-w-0 flex-1">
                        <div className="w-2.5 h-2.5 rounded-full mr-1.5 flex-shrink-0" style={{ backgroundColor: item.color }}></div>
                        <span className="text-gray-700 break-words">{item.name}</span>
                      </div>
                      <span className="font-semibold text-gray-900 ml-2 flex-shrink-0">
                        Rs. {item.value.toLocaleString('en-PK')}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-56 text-gray-500">
                <div className="text-center">
                  <DollarSign className="w-10 h-10 mx-auto mb-1 text-gray-300" />
                  <p className="text-xs">No income data available</p>
                </div>
              </div>
            )}
          </div>

          {/* Expense Categories */}
          <div className="bg-white rounded-lg shadow-sm p-3 border border-gray-100">
            <h3 className="text-base font-bold text-gray-900 mb-2">Expense by Category</h3>
            {expenseCategoryData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={expenseCategoryData}
                      cx="50%"
                      cy="50%"
                      labelLine={true}
                      label={CustomLabel}
                      outerRadius={75}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {expenseCategoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => `Rs. ${value.toLocaleString('en-PK')}`}
                      contentStyle={{ fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 space-y-1 max-h-40 overflow-y-auto pr-2 scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                  {expenseCategoryData.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-xs py-0.5">
                      <div className="flex items-center min-w-0 flex-1">
                        <div className="w-2.5 h-2.5 rounded-full mr-1.5 flex-shrink-0" style={{ backgroundColor: item.color }}></div>
                        <span className="text-gray-700 break-words">{item.name}</span>
                      </div>
                      <span className="font-semibold text-gray-900 ml-2 flex-shrink-0">
                        Rs. {item.value.toLocaleString('en-PK')}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-56 text-gray-500">
                <div className="text-center">
                  <ShoppingCart className="w-10 h-10 mx-auto mb-1 text-gray-300" />
                  <p className="text-xs">No expense data available</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </>
  );
};

export default Dashboard;

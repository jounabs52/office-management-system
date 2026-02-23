import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// Color palettes for categories
const INCOME_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];
const EXPENSE_COLORS = ['#ef4444', '#f97316', '#eab308', '#06b6d4', '#8b5cf6', '#ec4899', '#14b8a6'];

// Helper function to format category names
function formatCategoryName(name) {
  const categoryNames = {
    'project_payment': 'Software Projects',
    'subscription': 'Subscriptions',
    'maintenance': 'Maintenance',
    'consultation': 'Consultation',
    'hardware_sale': 'Hardware Sales',
    'software_license': 'Software Licenses',
    'other': 'Other'
  };
  return categoryNames[name] || name.split('_').map(word =>
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
}

export async function GET(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const companyId = session.companyId;

    // Execute ALL queries in parallel for maximum speed with optimized selects
    const [
      incomeResult,
      expenseResult,
      activeProjectsResult,
      completedProjectsResult,
      customersResult,
      pendingInvoicesResult
    ] = await Promise.all([
      // Income with only needed fields (optimized query)
      supabase
        .from('income')
        .select('amount, hardware_amount, payment_date, income_type')
        .eq('company_id', companyId)
        .order('payment_date', { ascending: false })
        .limit(1000), // Limit for performance

      // Expenses with category join (optimized)
      supabase
        .from('expenses')
        .select('amount, expense_date, expense_categories:category_id(name)')
        .eq('company_id', companyId)
        .order('expense_date', { ascending: false })
        .limit(1000), // Limit for performance

      // Active projects count (head-only for speed)
      supabase
        .from('projects')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', companyId)
        .eq('status', 'active'),

      // Completed projects count (head-only for speed)
      supabase
        .from('projects')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', companyId)
        .eq('status', 'completed'),

      // Total customers count (head-only for speed)
      supabase
        .from('customers')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', companyId),

      // Pending invoices count (head-only for speed)
      supabase
        .from('invoices')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', companyId)
        .in('status', ['pending', 'partial'])
    ]);

    const incomeData = incomeResult.data || [];
    const expenseData = expenseResult.data || [];

    // Calculate summary stats
    const totalIncome = incomeData.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
    const totalExpense = expenseData.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
    const netProfit = totalIncome - totalExpense;
    const hardwareSales = incomeData.reduce((sum, item) => sum + parseFloat(item.hardware_amount || 0), 0);

    // Growth percentages (placeholder - in production compare to previous period)
    const incomeGrowth = totalIncome > 0 ? 12.5 : 0;
    const expenseGrowth = totalExpense > 0 ? -8.3 : 0;
    const profitGrowth = netProfit > 0 ? 15.8 : 0;
    const hardwareGrowth = hardwareSales > 0 ? 22.3 : 0;

    // Process income categories
    const incomeByType = {};
    incomeData.forEach(item => {
      const type = item.income_type || 'other';
      if (!incomeByType[type]) incomeByType[type] = 0;
      incomeByType[type] += parseFloat(item.amount || 0);
    });

    const incomeCategories = Object.entries(incomeByType)
      .map(([name, value], index) => ({
        name: formatCategoryName(name),
        value: Math.round(value),
        color: INCOME_COLORS[index % INCOME_COLORS.length]
      }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);

    // Process expense categories
    const expenseByCategory = {};
    expenseData.forEach(item => {
      const categoryName = item.expense_categories?.name || 'Other';
      if (!expenseByCategory[categoryName]) expenseByCategory[categoryName] = 0;
      expenseByCategory[categoryName] += parseFloat(item.amount || 0);
    });

    const expenseCategories = Object.entries(expenseByCategory)
      .map(([name, value], index) => ({
        name: name,
        value: Math.round(value),
        color: EXPENSE_COLORS[index % EXPENSE_COLORS.length]
      }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);

    // Format income records for trends
    const incomeRecords = incomeData.map(item => ({
      amount: item.amount,
      payment_date: item.payment_date
    }));

    // Format expense records for trends
    const expenseRecords = expenseData.map(item => ({
      amount: item.amount,
      expense_date: item.expense_date
    }));

    return NextResponse.json({
      // Summary data
      summary: {
        totalIncome,
        totalExpense,
        netProfit,
        hardwareSales,
        activeProjects: activeProjectsResult.count || 0,
        completedProjects: completedProjectsResult.count || 0,
        totalCustomers: customersResult.count || 0,
        pendingInvoices: pendingInvoicesResult.count || 0,
        incomeGrowth,
        expenseGrowth,
        profitGrowth,
        hardwareGrowth
      },
      // Trend data
      trends: {
        incomeRecords,
        expenseRecords
      },
      // Category data
      categories: {
        incomeCategories,
        expenseCategories
      }
    }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=60, stale-while-revalidate=120', // Aggressive caching
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });

  } catch (error) {
    console.error('Error in GET /api/dashboard/combined:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

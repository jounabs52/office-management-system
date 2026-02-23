// app/api/dashboard/stats/route.js
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get('company_id') || 1;
    const period = searchParams.get('period') || 'monthly';

    // Get date range based on period
    const dateRange = getDateRange(period);
    
    // Fetch total income
    const { data: incomeData, error: incomeError } = await supabase
      .from('income')
      .select('amount, payment_date')
      .eq('company_id', companyId)
      .gte('payment_date', dateRange.start)
      .lte('payment_date', dateRange.end);

    if (incomeError) throw incomeError;

    const totalIncome = incomeData.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);

    // Fetch total expenses
    const { data: expenseData, error: expenseError } = await supabase
      .from('expenses')
      .select('amount, expense_date')
      .eq('company_id', companyId)
      .gte('expense_date', dateRange.start)
      .lte('expense_date', dateRange.end);

    if (expenseError) throw expenseError;

    const totalExpense = expenseData.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
    const netProfit = totalIncome - totalExpense;

    // Fetch hardware sales (from income where income_type = 'hardware_sale')
    const { data: hardwareData, error: hardwareError } = await supabase
      .from('income')
      .select('amount')
      .eq('company_id', companyId)
      .eq('income_type', 'hardware_sale')
      .gte('payment_date', dateRange.start)
      .lte('payment_date', dateRange.end);

    if (hardwareError) throw hardwareError;

    const hardwareSales = hardwareData.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);

    // Fetch active projects count
    const { count: activeProjects, error: projectsError } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .eq('status', 'active');

    if (projectsError) throw projectsError;

    // Fetch total customers count
    const { count: totalCustomers, error: customersError } = await supabase
      .from('customers')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId);

    if (customersError) throw customersError;

    // Fetch pending invoices count
    const { count: pendingInvoices, error: invoicesError } = await supabase
      .from('invoices')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .eq('status', 'pending');

    if (invoicesError) throw invoicesError;

    // Fetch completed projects count
    const { count: completedProjects, error: completedError } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .eq('status', 'completed');

    if (completedError) throw completedError;

    // Calculate growth percentages (compare with previous period)
    const previousDateRange = getPreviousDateRange(period);
    
    const { data: previousIncome } = await supabase
      .from('income')
      .select('amount')
      .eq('company_id', companyId)
      .gte('payment_date', previousDateRange.start)
      .lte('payment_date', previousDateRange.end);

    const { data: previousExpense } = await supabase
      .from('expenses')
      .select('amount')
      .eq('company_id', companyId)
      .gte('expense_date', previousDateRange.start)
      .lte('expense_date', previousDateRange.end);

    const { data: previousHardware } = await supabase
      .from('income')
      .select('amount')
      .eq('company_id', companyId)
      .eq('income_type', 'hardware_sale')
      .gte('payment_date', previousDateRange.start)
      .lte('payment_date', previousDateRange.end);

    const prevTotalIncome = previousIncome?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
    const prevTotalExpense = previousExpense?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
    const prevHardwareSales = previousHardware?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
    const prevNetProfit = prevTotalIncome - prevTotalExpense;

    const incomeGrowth = prevTotalIncome > 0 ? ((totalIncome - prevTotalIncome) / prevTotalIncome * 100).toFixed(1) : 0;
    const expenseGrowth = prevTotalExpense > 0 ? ((totalExpense - prevTotalExpense) / prevTotalExpense * 100).toFixed(1) : 0;
    const profitGrowth = prevNetProfit > 0 ? ((netProfit - prevNetProfit) / prevNetProfit * 100).toFixed(1) : 0;
    const hardwareGrowth = prevHardwareSales > 0 ? ((hardwareSales - prevHardwareSales) / prevHardwareSales * 100).toFixed(1) : 0;

    return NextResponse.json({
      totalIncome,
      totalExpense,
      netProfit,
      hardwareSales,
      activeProjects: activeProjects || 0,
      totalCustomers: totalCustomers || 0,
      pendingInvoices: pendingInvoices || 0,
      completedProjects: completedProjects || 0,
      incomeGrowth: parseFloat(incomeGrowth),
      expenseGrowth: parseFloat(expenseGrowth),
      profitGrowth: parseFloat(profitGrowth),
      hardwareGrowth: parseFloat(hardwareGrowth)
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    );
  }
}

function getDateRange(period) {
  const today = new Date();
  let start, end;

  switch (period) {
    case 'weekly':
      start = new Date(today);
      start.setDate(today.getDate() - 7);
      end = today;
      break;
    case 'yearly':
      start = new Date(today.getFullYear(), 0, 1);
      end = new Date(today.getFullYear(), 11, 31);
      break;
    case 'monthly':
    default:
      start = new Date(today.getFullYear(), today.getMonth(), 1);
      end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      break;
  }

  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0]
  };
}

function getPreviousDateRange(period) {
  const today = new Date();
  let start, end;

  switch (period) {
    case 'weekly':
      start = new Date(today);
      start.setDate(today.getDate() - 14);
      end = new Date(today);
      end.setDate(today.getDate() - 7);
      break;
    case 'yearly':
      start = new Date(today.getFullYear() - 1, 0, 1);
      end = new Date(today.getFullYear() - 1, 11, 31);
      break;
    case 'monthly':
    default:
      start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      end = new Date(today.getFullYear(), today.getMonth(), 0);
      break;
  }

  return {
    start: start.toISOString().split('T')[0],
    end: end.toISOString().split('T')[0]
  };
}
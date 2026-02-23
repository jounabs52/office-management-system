// app/api/dashboard/income-expense/route.js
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

    let chartData = [];

    if (period === 'weekly') {
      chartData = await getWeeklyData(companyId);
    } else if (period === 'yearly') {
      chartData = await getYearlyData(companyId);
    } else {
      chartData = await getMonthlyData(companyId);
    }

    return NextResponse.json(chartData);

  } catch (error) {
    console.error('Income/Expense data error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch income/expense data' },
      { status: 500 }
    );
  }
}

async function getWeeklyData(companyId) {
  const today = new Date();
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const data = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    const dayName = weekDays[date.getDay() === 0 ? 6 : date.getDay() - 1];

    // Get income for this day
    const { data: incomeData } = await supabase
      .from('income')
      .select('amount')
      .eq('company_id', companyId)
      .eq('payment_date', dateStr);

    const income = incomeData?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;

    // Get expenses for this day
    const { data: expenseData } = await supabase
      .from('expenses')
      .select('amount')
      .eq('company_id', companyId)
      .eq('expense_date', dateStr);

    const expense = expenseData?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;

    data.push({
      name: dayName,
      income: Math.round(income),
      expense: Math.round(expense)
    });
  }

  return data;
}

async function getMonthlyData(companyId) {
  const currentYear = new Date().getFullYear();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const data = [];

  for (let month = 0; month < 12; month++) {
    const startDate = new Date(currentYear, month, 1).toISOString().split('T')[0];
    const endDate = new Date(currentYear, month + 1, 0).toISOString().split('T')[0];

    // Get income for this month
    const { data: incomeData } = await supabase
      .from('income')
      .select('amount')
      .eq('company_id', companyId)
      .gte('payment_date', startDate)
      .lte('payment_date', endDate);

    const income = incomeData?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;

    // Get expenses for this month
    const { data: expenseData } = await supabase
      .from('expenses')
      .select('amount')
      .eq('company_id', companyId)
      .gte('expense_date', startDate)
      .lte('expense_date', endDate);

    const expense = expenseData?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;

    data.push({
      name: months[month],
      income: Math.round(income),
      expense: Math.round(expense)
    });
  }

  return data;
}

async function getYearlyData(companyId) {
  const currentYear = new Date().getFullYear();
  const data = [];

  for (let year = currentYear - 4; year <= currentYear; year++) {
    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;

    // Get income for this year
    const { data: incomeData } = await supabase
      .from('income')
      .select('amount')
      .eq('company_id', companyId)
      .gte('payment_date', startDate)
      .lte('payment_date', endDate);

    const income = incomeData?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;

    // Get expenses for this year
    const { data: expenseData } = await supabase
      .from('expenses')
      .select('amount')
      .eq('company_id', companyId)
      .gte('expense_date', startDate)
      .lte('expense_date', endDate);

    const expense = expenseData?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;

    data.push({
      name: year.toString(),
      income: Math.round(income),
      expense: Math.round(expense)
    });
  }

  return data;
}
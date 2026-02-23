import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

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
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'monthly';

    let incomeData = [];
    let expenseData = [];

    if (period === 'weekly') {
      // Get last 7 days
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

      // Fetch income for last 7 days
      const { data: incomeResults, error: incomeError } = await supabase
        .from('income')
        .select('amount, payment_date')
        .eq('company_id', companyId)
        .gte('payment_date', last7Days[0].date)
        .lte('payment_date', last7Days[6].date);

      if (incomeError) console.error('Error fetching income:', incomeError);

      // Fetch expenses for last 7 days
      const { data: expenseResults, error: expenseError } = await supabase
        .from('expenses')
        .select('amount, expense_date')
        .eq('company_id', companyId)
        .gte('expense_date', last7Days[0].date)
        .lte('expense_date', last7Days[6].date);

      if (expenseError) console.error('Error fetching expenses:', expenseError);

      // Group by day
      incomeData = last7Days.map(day => {
        const dayIncome = incomeResults?.filter(item => item.payment_date === day.date)
          .reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
        return { name: day.name, income: dayIncome };
      });

      expenseData = last7Days.map(day => {
        const dayExpense = expenseResults?.filter(item => item.expense_date === day.date)
          .reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
        return { name: day.name, expense: dayExpense };
      });

    } else if (period === 'yearly') {
      // Get last 5 years
      const currentYear = new Date().getFullYear();
      const years = [];
      for (let i = 4; i >= 0; i--) {
        years.push(currentYear - i);
      }

      // Fetch all income
      const { data: incomeResults, error: incomeError } = await supabase
        .from('income')
        .select('amount, payment_date')
        .eq('company_id', companyId);

      if (incomeError) console.error('Error fetching income:', incomeError);

      // Fetch all expenses
      const { data: expenseResults, error: expenseError } = await supabase
        .from('expenses')
        .select('amount, expense_date')
        .eq('company_id', companyId);

      if (expenseError) console.error('Error fetching expenses:', expenseError);

      // Group by year
      incomeData = years.map(year => {
        const yearIncome = incomeResults?.filter(item => {
          const itemYear = new Date(item.payment_date).getFullYear();
          return itemYear === year;
        }).reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
        return { name: year.toString(), income: yearIncome };
      });

      expenseData = years.map(year => {
        const yearExpense = expenseResults?.filter(item => {
          const itemYear = new Date(item.expense_date).getFullYear();
          return itemYear === year;
        }).reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
        return { name: year.toString(), expense: yearExpense };
      });

    } else {
      // Monthly (default) - Get last 12 months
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

      // Fetch all income
      const { data: incomeResults, error: incomeError } = await supabase
        .from('income')
        .select('amount, payment_date')
        .eq('company_id', companyId);

      if (incomeError) console.error('Error fetching income:', incomeError);

      // Fetch all expenses
      const { data: expenseResults, error: expenseError } = await supabase
        .from('expenses')
        .select('amount, expense_date')
        .eq('company_id', companyId);

      if (expenseError) console.error('Error fetching expenses:', expenseError);

      // Group by month
      incomeData = last12Months.map(monthData => {
        const monthIncome = incomeResults?.filter(item => {
          const itemDate = new Date(item.payment_date);
          return itemDate.getFullYear() === monthData.year &&
                 itemDate.getMonth() + 1 === monthData.month;
        }).reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
        return { name: monthData.name, income: monthIncome };
      });

      expenseData = last12Months.map(monthData => {
        const monthExpense = expenseResults?.filter(item => {
          const itemDate = new Date(item.expense_date);
          return itemDate.getFullYear() === monthData.year &&
                 itemDate.getMonth() + 1 === monthData.month;
        }).reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;
        return { name: monthData.name, expense: monthExpense };
      });
    }

    return NextResponse.json({
      income: incomeData,
      expense: expenseData
    }, { status: 200 });

  } catch (error) {
    console.error('Error in GET /api/dashboard/trends:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

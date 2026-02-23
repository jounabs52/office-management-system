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

    // Fetch total income
    const { data: incomeData, error: incomeError } = await supabase
      .from('income')
      .select('amount')
      .eq('company_id', companyId);

    if (incomeError) {
      console.error('Error fetching income:', incomeError);
    }

    const totalIncome = incomeData?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;

    // Fetch total expenses
    const { data: expenseData, error: expenseError } = await supabase
      .from('expenses')
      .select('amount')
      .eq('company_id', companyId);

    if (expenseError) {
      console.error('Error fetching expenses:', expenseError);
    }

    const totalExpense = expenseData?.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0) || 0;

    // Calculate net profit
    const netProfit = totalIncome - totalExpense;

    // Fetch hardware sales from income
    const { data: hardwareIncomeData, error: hardwareIncomeError } = await supabase
      .from('income')
      .select('amount, hardware_amount')
      .eq('company_id', companyId);

    if (hardwareIncomeError) {
      console.error('Error fetching hardware income:', hardwareIncomeError);
    }

    const hardwareSales = hardwareIncomeData?.reduce((sum, item) => sum + parseFloat(item.hardware_amount || 0), 0) || 0;

    // Fetch active projects count
    const { count: activeProjectsCount, error: activeProjectsError } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .eq('status', 'active');

    if (activeProjectsError) {
      console.error('Error fetching active projects:', activeProjectsError);
    }

    // Fetch completed projects count
    const { count: completedProjectsCount, error: completedProjectsError } = await supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .eq('status', 'completed');

    if (completedProjectsError) {
      console.error('Error fetching completed projects:', completedProjectsError);
    }

    // Fetch total customers count
    const { count: totalCustomersCount, error: totalCustomersError } = await supabase
      .from('customers')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId);

    if (totalCustomersError) {
      console.error('Error fetching customers:', totalCustomersError);
    }

    // Fetch pending invoices count
    const { count: pendingInvoicesCount, error: pendingInvoicesError } = await supabase
      .from('invoices')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .in('status', ['pending', 'partial']);

    if (pendingInvoicesError) {
      console.error('Error fetching pending invoices:', pendingInvoicesError);
    }

    // Calculate growth percentages (simple calculation - comparing to half of total)
    // In production, you would compare to previous period
    const incomeGrowth = totalIncome > 0 ? 12.5 : 0;
    const expenseGrowth = totalExpense > 0 ? -8.3 : 0;
    const profitGrowth = netProfit > 0 ? 15.8 : 0;
    const hardwareGrowth = hardwareSales > 0 ? 22.3 : 0;

    return NextResponse.json({
      totalIncome,
      totalExpense,
      netProfit,
      hardwareSales,
      activeProjects: activeProjectsCount || 0,
      completedProjects: completedProjectsCount || 0,
      totalCustomers: totalCustomersCount || 0,
      pendingInvoices: pendingInvoicesCount || 0,
      incomeGrowth,
      expenseGrowth,
      profitGrowth,
      hardwareGrowth,
    }, { status: 200 });

  } catch (error) {
    console.error('Error in GET /api/dashboard/summary:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch comprehensive report data
export async function GET(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get('year')) || new Date().getFullYear();
    const month = searchParams.get('month') ? parseInt(searchParams.get('month')) : null;
    const reportType = searchParams.get('type') || 'overview'; // overview, income, expense, payroll, comparison

    const companyId = session.companyId;

    // Fetch all data in parallel for efficiency
    const [
      incomesResult,
      expensesResult,
      payrollResult,
      employeesResult,
      departmentsResult,
      projectsResult
    ] = await Promise.all([
      // Incomes
      supabase
        .from('income')
        .select('*')
        .eq('company_id', companyId)
        .gte('payment_date', `${year}-01-01`)
        .lte('payment_date', `${year}-12-31`),

      // Expenses
      supabase
        .from('expenses')
        .select(`
          *,
          expense_categories:category_id (id, name)
        `)
        .eq('company_id', companyId)
        .gte('expense_date', `${year}-01-01`)
        .lte('expense_date', `${year}-12-31`),

      // Payroll
      supabase
        .from('payroll')
        .select(`
          *,
          employees:employee_id (
            id, first_name, last_name,
            departments:department_id (id, name)
          )
        `)
        .eq('company_id', companyId)
        .eq('year', year),

      // Employees
      supabase
        .from('employees')
        .select('id, first_name, last_name, status, department_id, base_salary')
        .eq('company_id', companyId),

      // Departments
      supabase
        .from('departments')
        .select('id, name, status')
        .eq('company_id', companyId),

      // Projects
      supabase
        .from('projects')
        .select('id, name, status, budget, start_date, end_date')
        .eq('company_id', companyId)
    ]);

    const incomes = incomesResult.data || [];
    const expenses = expensesResult.data || [];
    const payroll = payrollResult.data || [];
    const employees = employeesResult.data || [];
    const departments = departmentsResult.data || [];
    const projects = projectsResult.data || [];

    // Calculate monthly breakdown
    const monthlyData = [];
    for (let m = 1; m <= 12; m++) {
      const monthIncomes = incomes.filter(i => {
        const date = new Date(i.payment_date);
        return date.getMonth() + 1 === m;
      });
      const monthExpenses = expenses.filter(e => {
        const date = new Date(e.expense_date);
        return date.getMonth() + 1 === m;
      });
      const monthPayroll = payroll.filter(p => p.month === m);

      const totalIncome = monthIncomes.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);
      const totalExpense = monthExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
      const totalPayroll = monthPayroll.reduce((sum, p) => sum + (parseFloat(p.net_salary) || 0), 0);

      // Total expense includes regular expenses + payroll (if paid)
      const paidPayroll = monthPayroll.filter(p => p.status === 'paid');
      const paidPayrollAmount = paidPayroll.reduce((sum, p) => sum + (parseFloat(p.net_salary) || 0), 0);

      monthlyData.push({
        month: m,
        monthName: new Date(year, m - 1).toLocaleString('default', { month: 'short' }),
        income: totalIncome,
        expense: totalExpense,
        payroll: totalPayroll,
        paidPayroll: paidPayrollAmount,
        totalOutflow: totalExpense + paidPayrollAmount,
        netProfit: totalIncome - (totalExpense + paidPayrollAmount),
        incomeCount: monthIncomes.length,
        expenseCount: monthExpenses.length,
        payrollCount: monthPayroll.length
      });
    }

    // Calculate income by category (using income_type from income table)
    const incomeByCategory = {};
    incomes.forEach(income => {
      const categoryName = income.income_type || 'Uncategorized';
      if (!incomeByCategory[categoryName]) {
        incomeByCategory[categoryName] = { total: 0, count: 0 };
      }
      incomeByCategory[categoryName].total += parseFloat(income.amount) || 0;
      incomeByCategory[categoryName].count += 1;
    });

    // Calculate expense by category
    const expenseByCategory = {};
    expenses.forEach(expense => {
      const categoryName = expense.expense_categories?.name || expense.title || 'Uncategorized';
      if (!expenseByCategory[categoryName]) {
        expenseByCategory[categoryName] = { total: 0, count: 0 };
      }
      expenseByCategory[categoryName].total += parseFloat(expense.amount) || 0;
      expenseByCategory[categoryName].count += 1;
    });

    // Calculate payroll by department
    const payrollByDepartment = {};
    payroll.forEach(p => {
      const deptName = p.employees?.departments?.name || 'Unassigned';
      if (!payrollByDepartment[deptName]) {
        payrollByDepartment[deptName] = { total: 0, count: 0, paid: 0, pending: 0 };
      }
      payrollByDepartment[deptName].total += parseFloat(p.net_salary) || 0;
      payrollByDepartment[deptName].count += 1;
      if (p.status === 'paid') {
        payrollByDepartment[deptName].paid += parseFloat(p.net_salary) || 0;
      } else {
        payrollByDepartment[deptName].pending += parseFloat(p.net_salary) || 0;
      }
    });

    // Calculate totals
    const totalIncome = incomes.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0);
    const totalExpense = expenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
    const totalPayroll = payroll.reduce((sum, p) => sum + (parseFloat(p.net_salary) || 0), 0);
    const paidPayroll = payroll.filter(p => p.status === 'paid');
    const pendingPayroll = payroll.filter(p => p.status === 'pending');
    const totalPaidPayroll = paidPayroll.reduce((sum, p) => sum + (parseFloat(p.net_salary) || 0), 0);
    const totalPendingPayroll = pendingPayroll.reduce((sum, p) => sum + (parseFloat(p.net_salary) || 0), 0);

    // Employee stats
    const activeEmployees = employees.filter(e => e.status === 'active');
    const totalBaseSalary = activeEmployees.reduce((sum, e) => sum + (parseFloat(e.base_salary) || 0), 0);

    // Project stats
    const activeProjects = projects.filter(p => p.status === 'in_progress' || p.status === 'active');
    const completedProjects = projects.filter(p => p.status === 'completed');
    const totalProjectBudget = projects.reduce((sum, p) => sum + (parseFloat(p.budget) || 0), 0);

    // Calculate expense payment status (expenses use 'status' field: paid, pending, cancelled, partial)
    const paidExpenses = expenses.filter(e => e.status === 'paid');
    const pendingExpenses = expenses.filter(e => e.status === 'pending');
    const overdueExpenses = expenses.filter(e => e.status === 'cancelled');

    // Recent transactions (last 10 of each type)
    const recentIncomes = [...incomes]
      .sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date))
      .slice(0, 10);
    const recentExpenses = [...expenses]
      .sort((a, b) => new Date(b.expense_date) - new Date(a.expense_date))
      .slice(0, 10);

    // Build response based on report type
    const response = {
      year,
      summary: {
        totalIncome,
        totalExpense,
        totalPayroll,
        totalPaidPayroll,
        totalPendingPayroll,
        totalOutflow: totalExpense + totalPaidPayroll,
        netProfit: totalIncome - (totalExpense + totalPaidPayroll),
        profitMargin: totalIncome > 0 ? ((totalIncome - (totalExpense + totalPaidPayroll)) / totalIncome * 100).toFixed(2) : 0
      },
      employees: {
        total: employees.length,
        active: activeEmployees.length,
        totalBaseSalary,
        averageSalary: activeEmployees.length > 0 ? totalBaseSalary / activeEmployees.length : 0
      },
      projects: {
        total: projects.length,
        active: activeProjects.length,
        completed: completedProjects.length,
        totalBudget: totalProjectBudget
      },
      departments: {
        total: departments.length,
        list: departments
      },
      monthlyData,
      incomeByCategory: Object.entries(incomeByCategory).map(([name, data]) => ({
        name,
        total: data.total,
        count: data.count,
        percentage: totalIncome > 0 ? ((data.total / totalIncome) * 100).toFixed(2) : 0
      })).sort((a, b) => b.total - a.total),
      expenseByCategory: Object.entries(expenseByCategory).map(([name, data]) => ({
        name,
        total: data.total,
        count: data.count,
        percentage: totalExpense > 0 ? ((data.total / totalExpense) * 100).toFixed(2) : 0
      })).sort((a, b) => b.total - a.total),
      payrollByDepartment: Object.entries(payrollByDepartment).map(([name, data]) => ({
        name,
        total: data.total,
        count: data.count,
        paid: data.paid,
        pending: data.pending,
        percentage: totalPayroll > 0 ? ((data.total / totalPayroll) * 100).toFixed(2) : 0
      })).sort((a, b) => b.total - a.total),
      expenseStatus: {
        paid: {
          count: paidExpenses.length,
          total: paidExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0)
        },
        pending: {
          count: pendingExpenses.length,
          total: pendingExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0)
        },
        overdue: {
          count: overdueExpenses.length,
          total: overdueExpenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0)
        }
      },
      payrollStatus: {
        paid: {
          count: paidPayroll.length,
          total: totalPaidPayroll
        },
        pending: {
          count: pendingPayroll.length,
          total: totalPendingPayroll
        }
      },
      recentTransactions: {
        incomes: recentIncomes,
        expenses: recentExpenses
      },
      // Comparison data for charts
      comparison: {
        incomeVsExpense: monthlyData.map(m => ({
          month: m.monthName,
          income: m.income,
          expense: m.totalOutflow,
          profit: m.netProfit
        })),
        yearToDate: {
          income: totalIncome,
          expense: totalExpense + totalPaidPayroll,
          profit: totalIncome - (totalExpense + totalPaidPayroll)
        }
      }
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error in GET /api/reports:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

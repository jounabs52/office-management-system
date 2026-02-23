import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// Color palette for categories
const INCOME_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];
const EXPENSE_COLORS = ['#ef4444', '#f97316', '#eab308', '#06b6d4', '#8b5cf6', '#ec4899', '#14b8a6'];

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

    // Fetch income by type
    const { data: incomeResults, error: incomeError } = await supabase
      .from('income')
      .select('income_type, amount')
      .eq('company_id', companyId);

    if (incomeError) {
      console.error('Error fetching income:', incomeError);
    }

    // Group income by type
    const incomeByType = {};
    incomeResults?.forEach(item => {
      const type = item.income_type || 'other';
      if (!incomeByType[type]) {
        incomeByType[type] = 0;
      }
      incomeByType[type] += parseFloat(item.amount || 0);
    });

    // Convert to array and format
    const incomeCategories = Object.entries(incomeByType)
      .map(([name, value], index) => ({
        name: formatCategoryName(name),
        value: Math.round(value),
        color: INCOME_COLORS[index % INCOME_COLORS.length]
      }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);

    // Fetch expenses by category
    const { data: expenseResults, error: expenseError } = await supabase
      .from('expenses')
      .select(`
        amount,
        expense_categories:category_id (
          name
        )
      `)
      .eq('company_id', companyId);

    if (expenseError) {
      console.error('Error fetching expenses:', expenseError);
    }

    // Group expenses by category
    const expenseByCategory = {};
    expenseResults?.forEach(item => {
      const categoryName = item.expense_categories?.name || 'Other';
      if (!expenseByCategory[categoryName]) {
        expenseByCategory[categoryName] = 0;
      }
      expenseByCategory[categoryName] += parseFloat(item.amount || 0);
    });

    // Convert to array and format
    const expenseCategories = Object.entries(expenseByCategory)
      .map(([name, value], index) => ({
        name: name,
        value: Math.round(value),
        color: EXPENSE_COLORS[index % EXPENSE_COLORS.length]
      }))
      .filter(item => item.value > 0)
      .sort((a, b) => b.value - a.value);

    return NextResponse.json({
      incomeCategories,
      expenseCategories
    }, { status: 200 });

  } catch (error) {
    console.error('Error in GET /api/dashboard/categories:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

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

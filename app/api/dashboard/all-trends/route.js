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

    // Fetch ALL income records with minimal fields (only what's needed)
    const { data: incomeRecords, error: incomeError } = await supabase
      .from('income')
      .select('amount, payment_date')
      .eq('company_id', companyId)
      .order('payment_date', { ascending: true });

    if (incomeError) {
      console.error('Error fetching income records:', incomeError);
    }

    // Fetch ALL expense records with minimal fields (only what's needed)
    const { data: expenseRecords, error: expenseError } = await supabase
      .from('expenses')
      .select('amount, expense_date')
      .eq('company_id', companyId)
      .order('expense_date', { ascending: true });

    if (expenseError) {
      console.error('Error fetching expense records:', expenseError);
    }

    return NextResponse.json({
      incomeRecords: incomeRecords || [],
      expenseRecords: expenseRecords || []
    }, { status: 200 });

  } catch (error) {
    console.error('Error in GET /api/dashboard/all-trends:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

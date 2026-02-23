import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch expense balance by title
export async function GET(request) {
  try {
    const session = await getSession();
    if (!session || !session.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const title = searchParams.get('title');

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const companyId = session.companyId;

    // Fetch all expenses with the given title
    const { data: expenses, error } = await supabase
      .from('expenses')
      .select('id, title, amount, status, payment_method, expense_date')
      .eq('company_id', companyId)
      .eq('title', title)
      .order('expense_date', { ascending: false });

    if (error) {
      console.error('Database error fetching expenses:', error);
      return NextResponse.json({ error: 'Failed to fetch expenses' }, { status: 500 });
    }

    if (!expenses || expenses.length === 0) {
      return NextResponse.json({
        title,
        total_amount: 0,
        paid_amount: 0,
        pending_amount: 0,
        pending_count: 0,
        total_count: 0,
        expenses: []
      }, { status: 200 });
    }

    // Fetch all ledger entries (payments) related to these expenses
    const expenseIds = expenses.map(exp => exp.id);
    const { data: ledgerEntries } = await supabase
      .from('ledger_entries')
      .select('reference_id, credit')
      .eq('company_id', companyId)
      .eq('reference_type', 'expense')
      .in('reference_id', expenseIds);

    // Calculate paid amount for each expense from ledger entries (credit = payment out)
    const paymentsByExpense = {};
    if (ledgerEntries && ledgerEntries.length > 0) {
      ledgerEntries.forEach(entry => {
        if (!paymentsByExpense[entry.reference_id]) {
          paymentsByExpense[entry.reference_id] = 0;
        }
        paymentsByExpense[entry.reference_id] += parseFloat(entry.credit) || 0;
      });
    }

    // Calculate totals
    const totalAmount = expenses.reduce((sum, exp) => sum + (parseFloat(exp.amount) || 0), 0);

    let paidAmount = 0;
    let pendingCount = 0;

    // Format individual expenses with their details
    const expensesList = expenses.map(exp => {
      const totalAmt = parseFloat(exp.amount) || 0;
      const paidAmt = paymentsByExpense[exp.id] || 0;
      const remainingAmt = totalAmt - paidAmt;

      // Determine status based on payment
      let status = 'pending';
      if (paidAmt >= totalAmt) {
        status = 'paid';
        paidAmount += totalAmt;
      } else if (paidAmt > 0) {
        status = 'partial';
        paidAmount += paidAmt;
        pendingCount++;
      } else {
        status = 'pending';
        pendingCount++;
      }

      // Use database status if available and makes sense
      if (exp.status) {
        status = exp.status;
      }

      return {
        id: exp.id,
        title: exp.title,
        expense_date: exp.expense_date,
        amount: totalAmt,
        paid_amount: paidAmt,
        remaining_amount: Math.max(0, remainingAmt),
        status: status
      };
    });

    const pendingAmount = totalAmount - paidAmount;

    return NextResponse.json({
      title,
      total_amount: totalAmount,
      paid_amount: paidAmount,
      pending_amount: Math.max(0, pendingAmount),
      pending_count: pendingCount,
      total_count: expenses.length,
      expenses: expensesList // Include individual expenses
    }, { status: 200 });

  } catch (error) {
    console.error('Error in GET expense balance:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

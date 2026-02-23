import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// Helper function to format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount || 0);
};

// POST - Process payment against an expense
export async function POST(request) {
  try {
    const session = await getSession();
    if (!session || !session.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      expense_id,
      payment_date,
      payment_method,
      transaction_id,
      amount,
      payee_name,
      description
    } = body;

    // Validation
    if (!expense_id) {
      return NextResponse.json({ error: 'Expense ID is required' }, { status: 400 });
    }

    if (!payment_method) {
      return NextResponse.json({ error: 'Payment method is required' }, { status: 400 });
    }

    if (!amount || parseFloat(amount) <= 0) {
      return NextResponse.json({ error: 'Valid amount is required' }, { status: 400 });
    }

    if (!payment_date) {
      return NextResponse.json({ error: 'Payment date is required' }, { status: 400 });
    }

    // Fetch the expense
    const { data: expense, error: fetchError } = await supabase
      .from('expenses')
      .select('*, expense_categories(name)')
      .eq('id', expense_id)
      .eq('company_id', session.companyId)
      .single();

    if (fetchError || !expense) {
      console.error('Error fetching expense:', fetchError);
      return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
    }

    const paymentAmount = parseFloat(amount);
    const expenseAmount = parseFloat(expense.amount);

    // Fetch existing payments for this expense from ledger entries
    const { data: existingPayments } = await supabase
      .from('ledger_entries')
      .select('credit')
      .eq('company_id', session.companyId)
      .eq('reference_type', 'expense')
      .eq('reference_id', expense_id);

    // Calculate current paid amount from ledger entries (credit = payment out)
    const currentPaidAmount = (existingPayments || []).reduce((sum, p) => sum + (parseFloat(p.credit) || 0), 0);

    // Calculate new paid amount
    const newPaidAmount = currentPaidAmount + paymentAmount;

    // Validate payment amount
    if (newPaidAmount > expenseAmount) {
      return NextResponse.json(
        { error: `Payment amount exceeds remaining balance. Remaining: ${formatCurrency(expenseAmount - currentPaidAmount)}` },
        { status: 400 }
      );
    }

    // Calculate new status
    let newStatus = 'pending';
    if (newPaidAmount >= expenseAmount) {
      newStatus = 'paid';
    } else if (newPaidAmount > 0) {
      newStatus = 'partial';
    }

    // Update expense status only
    const { error: updateError } = await supabase
      .from('expenses')
      .update({
        status: newStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', expense_id)
      .eq('company_id', session.companyId);

    if (updateError) {
      console.error('Error updating expense:', updateError);
      return NextResponse.json({ error: 'Failed to update expense' }, { status: 500 });
    }

    // Create ledger entry for expense payment (supplier ledger)
    // Find or create supplier
    let supplierId = null;
    const vendorName = payee_name || expense.title;

    // Try to find existing supplier
    const { data: existingSupplier } = await supabase
      .from('suppliers')
      .select('id')
      .eq('company_id', session.companyId)
      .ilike('name', vendorName)
      .limit(1)
      .single();

    if (existingSupplier) {
      supplierId = existingSupplier.id;
    } else {
      // Create new supplier
      const { data: newSupplier, error: supplierError } = await supabase
        .from('suppliers')
        .insert({
          company_id: session.companyId,
          name: vendorName.substring(0, 255),
          supplier_type: 'regular',
          total_purchases: 0,
          transaction_count: 0
        })
        .select('id')
        .single();

      if (!supplierError && newSupplier) {
        supplierId = newSupplier.id;
      }
    }

    // Create ledger entry for payment (CREDIT - money paid out)
    if (supplierId) {
      await supabase
        .from('ledger_entries')
        .insert({
          company_id: session.companyId,
          entity_type: 'supplier',
          entity_id: supplierId,
          entry_date: payment_date,
          description: `Payment for ${expense.title}`,
          reference_type: 'expense',
          reference_id: expense_id,
          debit: 0,
          credit: paymentAmount, // Credit (money paid out)
          payment_status: 'paid',
          payment_method: payment_method,
          notes: description || `${payment_method} payment - ${transaction_id || 'N/A'}`
        });

      // Update supplier statistics
      // Fetch current supplier data
      const { data: currentSupplier } = await supabase
        .from('suppliers')
        .select('total_purchases')
        .eq('id', supplierId)
        .single();

      const newTotalPurchases = (parseFloat(currentSupplier?.total_purchases) || 0) + paymentAmount;

      await supabase
        .from('suppliers')
        .update({
          total_purchases: newTotalPurchases,
          last_transaction_date: payment_date
        })
        .eq('id', supplierId);
    }

    return NextResponse.json({
      success: true,
      message: 'Payment processed successfully',
      expense_status: newStatus,
      paid_amount: newPaidAmount,
      remaining_amount: expenseAmount - newPaidAmount
    }, { status: 200 });

  } catch (error) {
    console.error('Error in POST /api/expenses/pay:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch a single expense by ID
export async function GET(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const { id } = await params;

    const { data: expense, error } = await supabase
      .from('expenses')
      .select(`
        *,
        expense_categories(id, name, description),
        employees(id, employee_id, first_name, last_name)
      `)
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (error || !expense) {
      return NextResponse.json(
        { error: 'Expense not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ expense }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in GET /api/expenses/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update an expense
export async function PUT(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const {
      title,
      category_id,
      amount,
      payment_method,
      transaction_id,
      bank_name,
      expense_date,
      employee_id,
      description,
      remarks,
      receipt_url,
      invoice_url
    } = body;

    // Validation
    if (!title || !title.trim()) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      );
    }

    if (!category_id) {
      return NextResponse.json(
        { error: 'Category is required' },
        { status: 400 }
      );
    }

    if (!amount || parseFloat(amount) <= 0) {
      return NextResponse.json(
        { error: 'Valid amount is required' },
        { status: 400 }
      );
    }

    if (!expense_date) {
      return NextResponse.json(
        { error: 'Expense date is required' },
        { status: 400 }
      );
    }

    // Check if expense exists and belongs to this company
    const { data: existingExpense, error: fetchError } = await supabase
      .from('expenses')
      .select('id')
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (fetchError || !existingExpense) {
      return NextResponse.json(
        { error: 'Expense not found' },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData = {
      title: title.trim(),
      category_id: parseInt(category_id),
      amount: parseFloat(amount),
      payment_method: payment_method?.trim() || null,
      transaction_id: transaction_id?.trim() || null,
      bank_name: bank_name?.trim() || null,
      expense_date,
      employee_id: employee_id ? parseInt(employee_id) : null,
      description: description?.trim() || null,
      remarks: remarks?.trim() || null,
      receipt_url: receipt_url?.trim() || null,
      invoice_url: invoice_url?.trim() || null,
      payment_status: payment_method ? 'direct' : 'pending',
      updated_at: new Date().toISOString()
    };

    // Update expense record
    const { data: expense, error: updateError } = await supabase
      .from('expenses')
      .update(updateData)
      .eq('id', id)
      .eq('company_id', session.companyId)
      .select(`
        *,
        expense_categories(id, name, description),
        employees(id, employee_id, first_name, last_name)
      `)
      .single();

    if (updateError) {
      console.error('Database error updating expense:', updateError);
      return NextResponse.json(
        { error: 'Failed to update expense', details: updateError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { expense, message: 'Expense updated successfully' },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Content-Type': 'application/json'
        }
      }
    );
  } catch (error) {
    console.error('Error in PUT /api/expenses/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete an expense
export async function DELETE(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Check if expense exists and belongs to this company
    const { data: existingExpense, error: fetchError } = await supabase
      .from('expenses')
      .select('id')
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (fetchError || !existingExpense) {
      return NextResponse.json(
        { error: 'Expense not found' },
        { status: 404 }
      );
    }

    // Delete the expense
    const { error: deleteError } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id)
      .eq('company_id', session.companyId);

    if (deleteError) {
      console.error('Database error deleting expense:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete expense', details: deleteError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: 'Expense deleted successfully' },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Content-Type': 'application/json'
        }
      }
    );
  } catch (error) {
    console.error('Error in DELETE /api/expenses/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

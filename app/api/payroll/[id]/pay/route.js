import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// POST - Process payroll payment
export async function POST(request, context) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const params = await context.params;
    const id = params.id;

    // Fetch the payroll record
    const { data: payroll, error: fetchError } = await supabase
      .from('payroll')
      .select(`
        *,
        employees:employee_id (
          id,
          first_name,
          last_name,
          employee_id
        )
      `)
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (fetchError || !payroll) {
      return NextResponse.json(
        { error: 'Payroll record not found' },
        { status: 404 }
      );
    }

    // Check if already paid
    if (payroll.status === 'paid') {
      return NextResponse.json(
        { error: 'This payroll has already been paid' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { payment_method, transaction_id, payment_date } = body;

    // Validation
    if (!payment_method) {
      return NextResponse.json(
        { error: 'Payment method is required' },
        { status: 400 }
      );
    }

    const paymentDateValue = payment_date || new Date().toISOString().split('T')[0];

    // Update the payroll record to paid
    const { data: updatedPayroll, error: updateError } = await supabase
      .from('payroll')
      .update({
        status: 'paid',
        payment_method,
        transaction_id: transaction_id || null,
        payment_date: paymentDateValue,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('company_id', session.companyId)
      .select(`
        *,
        employees:employee_id (
          id,
          first_name,
          last_name,
          email,
          employee_id,
          departments:department_id (
            id,
            name
          ),
          designations:designation_id (
            id,
            name
          )
        )
      `)
      .single();

    if (updateError) {
      console.error('Database error updating payroll:', updateError);
      return NextResponse.json(
        { error: 'Failed to process payment' },
        { status: 500 }
      );
    }

    // Get or create 'Salary' expense category
    let salaryCategoryId = null;
    const { data: existingCategory } = await supabase
      .from('expense_categories')
      .select('id')
      .eq('company_id', session.companyId)
      .ilike('name', 'salary')
      .single();

    if (existingCategory) {
      salaryCategoryId = existingCategory.id;
    } else {
      // Create salary category if it doesn't exist
      const { data: newCategory } = await supabase
        .from('expense_categories')
        .insert([{
          company_id: session.companyId,
          name: 'Salary',
          description: 'Employee salary expenses'
        }])
        .select('id')
        .single();

      if (newCategory) {
        salaryCategoryId = newCategory.id;
      }
    }

    // Create expense entry for salary payment
    if (salaryCategoryId) {
      const employeeName = payroll.employees
        ? `${payroll.employees.first_name} ${payroll.employees.last_name}`
        : 'Unknown Employee';

      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];

      const expenseDescription = `Salary payment for ${employeeName} - ${monthNames[payroll.month - 1]} ${payroll.year}`;

      await supabase
        .from('expenses')
        .insert([{
          company_id: session.companyId,
          category_id: salaryCategoryId,
          description: expenseDescription,
          amount: payroll.net_salary,
          payment_status: 'paid',
          paid_date: paymentDateValue
        }]);
    }

    return NextResponse.json({
      payroll: updatedPayroll,
      message: 'Payment processed successfully'
    });
  } catch (error) {
    console.error('Error in POST /api/payroll/[id]/pay:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

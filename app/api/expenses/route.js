import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch all expenses for the logged-in company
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
    const categoryId = searchParams.get('category_id');
    const paymentMethod = searchParams.get('payment_method');
    const employeeId = searchParams.get('employee_id');
    const dateFrom = searchParams.get('date_from');
    const dateTo = searchParams.get('date_to');
    const status = searchParams.get('status');

    let query = supabase
      .from('expenses')
      .select(`
        *,
        expense_categories(id, name, description),
        employees(id, employee_id, first_name, last_name)
      `)
      .eq('company_id', session.companyId)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1000);

    if (categoryId) {
      query = query.eq('category_id', categoryId);
    }

    if (paymentMethod) {
      query = query.eq('payment_method', paymentMethod);
    }

    if (employeeId) {
      query = query.eq('employee_id', employeeId);
    }

    if (status) {
      query = query.eq('status', status);
    }

    if (dateFrom) {
      query = query.gte('expense_date', dateFrom);
    }

    if (dateTo) {
      query = query.lte('expense_date', dateTo);
    }

    const { data: expenses, error } = await query;

    if (error) {
      console.error('Database error fetching expenses:', error);
      return NextResponse.json(
        { error: 'Failed to fetch expenses' },
        { status: 500 }
      );
    }

    return NextResponse.json({ expenses: expenses || [] }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=30, stale-while-revalidate=60',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in GET /api/expenses:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new expense
export async function POST(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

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
      invoice_url,
      status,
      vendor_name
    } = body;

    // Validation
    if (!title || !title.trim()) {
      return NextResponse.json(
        { error: 'Title is required' },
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

    // Auto-create purchase invoice if vendor_name is provided (from Payment Out)
    let purchaseInvoiceId = null;
    if (vendor_name && vendor_name.trim() && payment_method) {
      // Generate purchase invoice number using JavaScript (no database function needed)
      const currentYear = new Date(expense_date).getFullYear();

      // Get count of purchase invoices for this company in current year
      const { data: existingInvoices, error: countError } = await supabase
        .from('purchase_invoices')
        .select('id', { count: 'exact', head: false })
        .eq('company_id', session.companyId)
        .gte('invoice_date', `${currentYear}-01-01`)
        .lte('invoice_date', `${currentYear}-12-31`);

      if (countError) {
        console.error('Error counting purchase invoices:', countError);
        return NextResponse.json(
          { error: 'Failed to generate invoice number', details: countError.message },
          { status: 500 }
        );
      }

      // Generate purchase invoice number: PINV-YYYY-0001, PINV-YYYY-0002, etc.
      const nextNumber = (existingInvoices?.length || 0) + 1;
      const invoiceNumber = `PINV-${currentYear}-${String(nextNumber).padStart(4, '0')}`;

      // Create purchase invoice
      const { data: purchaseInvoice, error: purchaseInvoiceError } = await supabase
        .from('purchase_invoices')
        .insert({
          company_id: session.companyId,
          supplier_id: null, // No supplier link for now
          invoice_number: invoiceNumber,
          invoice_date: expense_date,
          vendor_name: vendor_name.trim(),
          vendor_email: null,
          vendor_phone: null,
          subtotal: parseFloat(amount),
          tax_percentage: 0,
          tax_amount: 0,
          total_amount: parseFloat(amount),
          payment_method: payment_method,
          payment_status: 'paid',
          paid_amount: parseFloat(amount),
          notes: description?.trim() || 'Auto-generated from Payment Out'
        })
        .select()
        .single();

      if (purchaseInvoiceError) {
        console.error('Error creating purchase invoice:', purchaseInvoiceError);
        return NextResponse.json(
          { error: 'Failed to create purchase invoice', details: purchaseInvoiceError.message },
          { status: 500 }
        );
      }

      // Create purchase invoice item
      const { error: itemError } = await supabase
        .from('purchase_invoice_items')
        .insert({
          invoice_id: purchaseInvoice.id,
          item_type: 'expense',
          item_id: null,
          description: description?.trim() || `Payment for ${title.trim()}`,
          quantity: 1,
          unit_price: parseFloat(amount),
          amount: parseFloat(amount)
        });

      if (itemError) {
        console.error('Error creating purchase invoice item:', itemError);
        // Rollback purchase invoice
        await supabase.from('purchase_invoices').delete().eq('id', purchaseInvoice.id);
        return NextResponse.json(
          { error: 'Failed to create invoice items', details: itemError.message },
          { status: 500 }
        );
      }

      purchaseInvoiceId = purchaseInvoice.id;
    }

    // Prepare expense data
    const expenseData = {
      company_id: session.companyId,
      title: title.trim(),
      category_id: category_id ? parseInt(category_id) : null,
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
      status: status || 'pending',
      payment_status: payment_method ? 'paid' : 'pending',
      created_by: session.userId || null
    };

    // Insert expense record
    const { data: expense, error: expenseError } = await supabase
      .from('expenses')
      .insert([expenseData])
      .select(`
        *,
        expense_categories(id, name, description),
        employees(id, employee_id, first_name, last_name)
      `)
      .single();

    if (expenseError) {
      console.error('Database error creating expense:', expenseError);
      // Rollback purchase invoice if created
      if (purchaseInvoiceId) {
        await supabase.from('purchase_invoices').delete().eq('id', purchaseInvoiceId);
      }
      return NextResponse.json(
        { error: 'Failed to create expense', details: expenseError.message },
        { status: 500 }
      );
    }

    // Create ledger entry manually (if triggers don't exist)
    try {
      // Try to find or create supplier
      let supplierId = null;

      if (vendor_name && vendor_name.trim()) {
        // Check if supplier exists
        const { data: existingSupplier } = await supabase
          .from('suppliers')
          .select('id')
          .eq('company_id', session.companyId)
          .ilike('name', vendor_name.trim())
          .limit(1)
          .single();

        if (existingSupplier) {
          supplierId = existingSupplier.id;
        } else {
          // Create new supplier
          const { data: newSupplier } = await supabase
            .from('suppliers')
            .insert({
              company_id: session.companyId,
              name: vendor_name.trim(),
              supplier_type: 'regular',
              total_purchases: 0,
              transaction_count: 0
            })
            .select('id')
            .single();

          if (newSupplier) {
            supplierId = newSupplier.id;
          }
        }
      }

      // Create ledger entry for expense (supplier owes/we paid)
      if (supplierId) {
        await supabase
          .from('ledger_entries')
          .insert({
            company_id: session.companyId,
            entity_type: 'supplier',
            entity_id: supplierId,
            entry_date: expense_date,
            description: `Expense: ${title.trim()}`,
            reference_type: 'expense',
            reference_id: expense.id,
            debit: parseFloat(amount),
            credit: 0,
            payment_status: payment_method ? 'paid' : 'pending',
            payment_method: payment_method || null,
            notes: description?.trim() || null
          });

        // Update supplier statistics
        await supabase
          .from('suppliers')
          .update({
            total_purchases: supabase.raw('COALESCE(total_purchases, 0) + ?', [parseFloat(amount)]),
            transaction_count: supabase.raw('COALESCE(transaction_count, 0) + 1'),
            last_transaction_date: expense_date
          })
          .eq('id', supplierId)
          .then(() => {}).catch(() => {});
      }
    } catch (ledgerError) {
      console.warn('Could not create ledger entry (triggers may not be set up):', ledgerError);
      // Don't fail the expense if ledger creation fails
    }

    return NextResponse.json(
      {
        expense,
        purchase_invoice_id: purchaseInvoiceId,
        message: purchaseInvoiceId
          ? 'Expense and purchase invoice created successfully'
          : 'Expense recorded successfully'
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error in POST /api/expenses:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

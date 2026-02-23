import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch all payments for the logged-in company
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
    const customerId = searchParams.get('customer_id');
    const paymentMethod = searchParams.get('payment_method');
    const dateFrom = searchParams.get('date_from');
    const dateTo = searchParams.get('date_to');

    // Fetch Payment In (from customers)
    let paymentInQuery = supabase
      .from('payments')
      .select(`
        *,
        customers(id, name, business_name)
      `)
      .eq('company_id', session.companyId);

    if (customerId) {
      paymentInQuery = paymentInQuery.eq('customer_id', customerId);
    }

    if (paymentMethod) {
      paymentInQuery = paymentInQuery.eq('payment_method', paymentMethod);
    }

    if (dateFrom) {
      paymentInQuery = paymentInQuery.gte('payment_date', dateFrom);
    }

    if (dateTo) {
      paymentInQuery = paymentInQuery.lte('payment_date', dateTo);
    }

    const { data: paymentsIn, error: paymentInError } = await paymentInQuery;

    if (paymentInError) {
      console.error('Database error fetching payments in:', paymentInError);
      return NextResponse.json(
        { error: 'Failed to fetch payments' },
        { status: 500 }
      );
    }

    // Fetch Payment Out (from ledger entries for suppliers/expenses)
    let paymentOutQuery = supabase
      .from('ledger_entries')
      .select(`
        id,
        entry_date,
        credit,
        payment_method,
        description,
        notes,
        created_at,
        reference_type,
        reference_id,
        suppliers(id, name)
      `)
      .eq('company_id', session.companyId)
      .eq('entity_type', 'supplier')
      .eq('reference_type', 'expense')
      .gt('credit', 0);

    if (paymentMethod) {
      paymentOutQuery = paymentOutQuery.eq('payment_method', paymentMethod);
    }

    if (dateFrom) {
      paymentOutQuery = paymentOutQuery.gte('entry_date', dateFrom);
    }

    if (dateTo) {
      paymentOutQuery = paymentOutQuery.lte('entry_date', dateTo);
    }

    const { data: ledgerEntries, error: paymentOutError } = await paymentOutQuery;

    if (paymentOutError) {
      console.error('Database error fetching payments out:', paymentOutError);
      // Don't fail entirely, just return payments in
    }

    // Transform and combine both payment types
    const paymentsInFormatted = (paymentsIn || []).map(p => ({
      ...p,
      payment_type: 'in',
      party_name: p.customers?.name || 'Unknown Customer',
      party_business: p.customers?.business_name || '',
      party_type: 'Customer'
    }));

    const paymentsOutFormatted = (ledgerEntries || []).map(entry => ({
      id: entry.id,
      payment_date: entry.entry_date,
      amount: entry.credit,
      payment_method: entry.payment_method,
      transaction_id: null,
      bank_name: null,
      description: entry.description,
      created_at: entry.created_at,
      payment_type: 'out',
      party_name: entry.suppliers?.name || 'Unknown Supplier',
      party_business: '',
      party_type: 'Supplier/Vendor',
      reference_type: entry.reference_type,
      reference_id: entry.reference_id
    }));

    // Combine and sort by date
    const allPayments = [...paymentsInFormatted, ...paymentsOutFormatted];
    allPayments.sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date));

    return NextResponse.json({ payments: allPayments });
  } catch (error) {
    console.error('Error in GET /api/payments:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new payment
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
      payment_date,
      customer_id,
      invoice_id,
      payment_method,
      transaction_id,
      bank_name,
      amount,
      description
    } = body;

    // Validation
    if (!payment_date) {
      return NextResponse.json(
        { error: 'Payment date is required' },
        { status: 400 }
      );
    }

    if (!customer_id) {
      return NextResponse.json(
        { error: 'Customer is required' },
        { status: 400 }
      );
    }

    if (!payment_method) {
      return NextResponse.json(
        { error: 'Payment method is required' },
        { status: 400 }
      );
    }

    if (!amount || parseFloat(amount) <= 0) {
      return NextResponse.json(
        { error: 'Valid amount is required' },
        { status: 400 }
      );
    }

    // Use provided invoice_id if available, otherwise null (standalone payment)
    const createdInvoiceId = invoice_id ? parseInt(invoice_id) : null;

    // Prepare payment data
    const paymentData = {
      company_id: session.companyId,
      customer_id: parseInt(customer_id),
      invoice_id: createdInvoiceId,
      amount: parseFloat(amount),
      payment_method,
      transaction_id: transaction_id?.trim() || null,
      bank_name: bank_name?.trim() || null,
      payment_date,
      description: description?.trim() || null,
      created_by: session.userId || null
    };

    // Insert payment record
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .insert([paymentData])
      .select(`
        *,
        customers(id, name, business_name)
      `)
      .single();

    if (paymentError) {
      console.error('Database error creating payment:', paymentError);
      return NextResponse.json(
        { error: 'Failed to create payment', details: paymentError.message },
        { status: 500 }
      );
    }

    // Ledger entry is automatically created by database trigger
    // No need to manually create it here to avoid duplicates

    // Update sales orders' payment status using FIFO allocation
    try {
      // Get all sales for this customer, ordered by creation date (FIFO)
      const { data: customerSales } = await supabase
        .from('sales')
        .select('id, total_amount, created_at')
        .eq('customer_id', parseInt(customer_id))
        .eq('company_id', session.companyId)
        .in('payment_status', ['pending', 'partial'])
        .order('created_at', { ascending: true });

      if (customerSales && customerSales.length > 0) {
        // Get all payments for this customer including the one we just created
        const { data: allPayments } = await supabase
          .from('payments')
          .select('amount')
          .eq('customer_id', parseInt(customer_id))
          .eq('company_id', session.companyId);

        const totalPaid = (allPayments || []).reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

        // Allocate payments to sales using FIFO (oldest first)
        let remainingPayment = totalPaid;
        const salesToUpdate = [];

        for (const sale of customerSales) {
          const saleAmount = parseFloat(sale.total_amount) || 0;
          let newStatus = 'pending';

          if (remainingPayment > 0) {
            if (remainingPayment >= saleAmount) {
              // Fully paid
              remainingPayment -= saleAmount;
              newStatus = 'paid';
            } else {
              // Partially paid
              newStatus = 'partial';
              remainingPayment = 0;
            }
          }

          if (newStatus !== 'pending') {
            salesToUpdate.push({ id: sale.id, payment_status: newStatus });
          }

          // Stop if no more payment to allocate
          if (remainingPayment === 0) break;
        }

        // Update sales in database
        for (const update of salesToUpdate) {
          await supabase
            .from('sales')
            .update({ payment_status: update.payment_status })
            .eq('id', update.id);
        }
      }
    } catch (salesUpdateError) {
      console.warn('Could not update sales payment status:', salesUpdateError);
      // Don't fail the payment if sales update fails
    }

    return NextResponse.json(
      { payment, message: 'Payment created successfully' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error in POST /api/payments:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

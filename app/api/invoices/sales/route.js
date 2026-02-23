import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customer_id');
    const paymentStatus = searchParams.get('payment_status');

    // Build query for sales invoices
    let query = supabase
      .from('sales_invoices')
      .select(`
        *,
        customer:customers(id, name, email, phone, business_name)
      `)
      .eq('company_id', session.companyId)
      .order('issue_date', { ascending: false });

    // Apply filters
    if (customerId && customerId !== 'all') {
      query = query.eq('customer_id', parseInt(customerId));
    }
    if (paymentStatus && paymentStatus !== 'all') {
      query = query.eq('payment_status', paymentStatus);
    }

    const { data: invoices, error } = await query;

    if (error) {
      console.error('Error fetching sales invoices:', error);
      return NextResponse.json(
        { error: 'Failed to fetch sales invoices' },
        { status: 500 }
      );
    }

    // Calculate stats
    const stats = {
      total_invoices: invoices.length,
      total_amount: invoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0),
      paid_count: invoices.filter(inv => inv.payment_status === 'paid').length,
      pending_count: invoices.filter(inv => inv.payment_status === 'unpaid' || inv.payment_status === 'partial').length
    };

    return NextResponse.json({
      invoices,
      stats
    });
  } catch (error) {
    console.error('Error in GET /api/invoices/sales:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      customer_id,
      issue_date,
      due_date,
      items,
      subtotal,
      tax_percentage,
      tax_amount,
      discount,
      total_amount,
      notes,
      terms_conditions
    } = body;

    // Generate invoice number using database function
    const { data: invoiceNumberData, error: invoiceNumberError } = await supabase
      .rpc('generate_sales_invoice_number', { p_company_id: session.companyId });

    if (invoiceNumberError) {
      console.error('Error generating invoice number:', invoiceNumberError);
      return NextResponse.json(
        { error: 'Failed to generate invoice number' },
        { status: 500 }
      );
    }

    const invoice_number = invoiceNumberData;

    // Insert invoice
    const { data: invoice, error: invoiceError } = await supabase
      .from('sales_invoices')
      .insert({
        company_id: session.companyId,
        customer_id,
        invoice_number,
        issue_date,
        due_date,
        subtotal,
        tax_percentage: tax_percentage || 0,
        tax_amount: tax_amount || 0,
        discount: discount || 0,
        total_amount,
        paid_amount: 0,
        pending_amount: total_amount,
        payment_status: 'unpaid',
        notes,
        terms_conditions
      })
      .select()
      .single();

    if (invoiceError) {
      console.error('Error creating invoice:', invoiceError);
      return NextResponse.json(
        { error: 'Failed to create invoice' },
        { status: 500 }
      );
    }

    // Insert invoice items
    if (items && items.length > 0) {
      const invoiceItems = items.map(item => ({
        invoice_id: invoice.id,
        item_type: item.item_type || 'product',
        item_id: item.item_id || null,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        amount: item.amount
      }));

      const { error: itemsError } = await supabase
        .from('sales_invoice_items')
        .insert(invoiceItems);

      if (itemsError) {
        console.error('Error creating invoice items:', itemsError);
        // Rollback invoice creation
        await supabase.from('sales_invoices').delete().eq('id', invoice.id);
        return NextResponse.json(
          { error: 'Failed to create invoice items' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      { invoice, message: 'Invoice created successfully' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error in POST /api/invoices/sales:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

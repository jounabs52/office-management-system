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
    const supplierId = searchParams.get('supplier_id');
    const paymentStatus = searchParams.get('payment_status');

    // Build query for purchase invoices
    let query = supabase
      .from('purchase_invoices')
      .select(`
        *,
        supplier:suppliers(id, name, email, phone, business_name)
      `)
      .eq('company_id', session.companyId)
      .order('invoice_date', { ascending: false });

    // Apply filters
    if (supplierId && supplierId !== 'all') {
      query = query.eq('supplier_id', parseInt(supplierId));
    }
    if (paymentStatus && paymentStatus !== 'all') {
      query = query.eq('payment_status', paymentStatus);
    }

    const { data: invoices, error } = await query;

    if (error) {
      console.error('Error fetching purchase invoices:', error);
      return NextResponse.json(
        { error: 'Failed to fetch purchase invoices' },
        { status: 500 }
      );
    }

    // Calculate stats
    const now = new Date();
    const thisMonthInvoices = invoices.filter(inv => {
      const invDate = new Date(inv.invoice_date);
      return invDate.getMonth() === now.getMonth() && invDate.getFullYear() === now.getFullYear();
    });

    const uniqueSuppliers = [...new Set(invoices.map(inv => inv.supplier_id).filter(Boolean))];

    const stats = {
      total_purchases: invoices.length,
      total_amount: invoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0),
      suppliers_count: uniqueSuppliers.length,
      this_month: thisMonthInvoices.reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0)
    };

    return NextResponse.json({
      invoices,
      stats
    });
  } catch (error) {
    console.error('Error in GET /api/invoices/purchase:', error);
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
      supplier_id,
      invoice_date,
      vendor_name,
      vendor_email,
      vendor_phone,
      items,
      subtotal,
      tax_percentage,
      tax_amount,
      total_amount,
      payment_method,
      payment_status,
      paid_amount,
      notes
    } = body;

    // Generate invoice number using database function
    const { data: invoiceNumberData, error: invoiceNumberError } = await supabase
      .rpc('generate_purchase_invoice_number', { p_company_id: session.companyId });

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
      .from('purchase_invoices')
      .insert({
        company_id: session.companyId,
        supplier_id: supplier_id || null,
        invoice_number,
        invoice_date,
        vendor_name,
        vendor_email,
        vendor_phone,
        subtotal,
        tax_percentage: tax_percentage || 0,
        tax_amount: tax_amount || 0,
        total_amount,
        payment_method,
        payment_status: payment_status || 'paid',
        paid_amount: paid_amount || total_amount,
        notes
      })
      .select()
      .single();

    if (invoiceError) {
      console.error('Error creating purchase invoice:', invoiceError);
      return NextResponse.json(
        { error: 'Failed to create purchase invoice' },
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
        .from('purchase_invoice_items')
        .insert(invoiceItems);

      if (itemsError) {
        console.error('Error creating invoice items:', itemsError);
        // Rollback invoice creation
        await supabase.from('purchase_invoices').delete().eq('id', invoice.id);
        return NextResponse.json(
          { error: 'Failed to create invoice items' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json(
      { invoice, message: 'Purchase invoice created successfully' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error in POST /api/invoices/purchase:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

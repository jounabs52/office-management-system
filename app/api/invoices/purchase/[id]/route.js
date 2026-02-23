import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET single purchase invoice with items
export async function GET(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = params;

    // Fetch invoice with supplier details
    const { data: invoice, error: invoiceError } = await supabase
      .from('purchase_invoices')
      .select(`
        *,
        supplier:suppliers(*)
      `)
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (invoiceError || !invoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // Fetch invoice items
    const { data: items, error: itemsError } = await supabase
      .from('purchase_invoice_items')
      .select('*')
      .eq('invoice_id', id)
      .order('id', { ascending: true });

    if (itemsError) {
      console.error('Error fetching invoice items:', itemsError);
    }

    invoice.items = items || [];

    return NextResponse.json({ invoice });
  } catch (error) {
    console.error('Error in GET /api/invoices/purchase/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// UPDATE purchase invoice
export async function PUT(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = params;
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

    // Check if invoice exists and belongs to company
    const { data: existingInvoice, error: checkError } = await supabase
      .from('purchase_invoices')
      .select('id')
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (checkError || !existingInvoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // Update invoice
    const { data: invoice, error: updateError } = await supabase
      .from('purchase_invoices')
      .update({
        supplier_id: supplier_id || null,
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
      .eq('id', id)
      .eq('company_id', session.companyId)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating purchase invoice:', updateError);
      return NextResponse.json(
        { error: 'Failed to update purchase invoice' },
        { status: 500 }
      );
    }

    // Delete existing items
    await supabase
      .from('purchase_invoice_items')
      .delete()
      .eq('invoice_id', id);

    // Insert new items
    if (items && items.length > 0) {
      const invoiceItems = items.map(item => ({
        invoice_id: parseInt(id),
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
        console.error('Error updating invoice items:', itemsError);
      }
    }

    return NextResponse.json(
      { invoice, message: 'Purchase invoice updated successfully' }
    );
  } catch (error) {
    console.error('Error in PUT /api/invoices/purchase/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE purchase invoice
export async function DELETE(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = params;

    // Check if invoice exists and belongs to company
    const { data: existingInvoice, error: checkError } = await supabase
      .from('purchase_invoices')
      .select('id')
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (checkError || !existingInvoice) {
      return NextResponse.json(
        { error: 'Invoice not found' },
        { status: 404 }
      );
    }

    // Delete invoice (items will be deleted automatically due to CASCADE)
    const { error: deleteError } = await supabase
      .from('purchase_invoices')
      .delete()
      .eq('id', id)
      .eq('company_id', session.companyId);

    if (deleteError) {
      console.error('Error deleting purchase invoice:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete purchase invoice' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: 'Purchase invoice deleted successfully' }
    );
  } catch (error) {
    console.error('Error in DELETE /api/invoices/purchase/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

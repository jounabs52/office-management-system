import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    const session = await getSession();
    if (!session || !session.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const companyId = session.companyId;

    const { data, error } = await supabase
      .from('customer_invoices')
      .select(`
        *,
        subscription:subscription_id (product_name, frequency)
      `)
      .eq('company_id', companyId)
      .eq('customer_id', id)
      .order('issue_date', { ascending: false });

    if (error) {
      console.error('Error fetching invoices:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ invoices: data || [] }, { status: 200 });
  } catch (error) {
    console.error('Error in GET invoices:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    const session = await getSession();
    if (!session || !session.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const companyId = session.companyId;
    const body = await request.json();

    // Generate invoice number
    const { count } = await supabase
      .from('customer_invoices')
      .select('*', { count: 'exact', head: true })
      .eq('company_id', companyId);

    const invoiceNumber = body.invoice_number || `INV-${String((count || 0) + 1).padStart(4, '0')}`;

    const invoiceData = {
      company_id: companyId,
      customer_id: parseInt(id),
      subscription_id: body.subscription_id || null,
      invoice_number: invoiceNumber,
      status: body.status || 'open',
      subtotal: parseFloat(body.subtotal) || parseFloat(body.total) || 0,
      tax_amount: parseFloat(body.tax_amount) || 0,
      discount_amount: parseFloat(body.discount_amount) || 0,
      total: parseFloat(body.total) || 0,
      amount_paid: parseFloat(body.amount_paid) || 0,
      amount_due: parseFloat(body.amount_due) || parseFloat(body.total) || 0,
      currency: body.currency || 'PKR',
      period_start: body.period_start,
      period_end: body.period_end,
      issue_date: body.issue_date || new Date().toISOString().split('T')[0],
      due_date: body.due_date,
      frequency: body.frequency,
      notes: body.notes,
      metadata: body.metadata || {}
    };

    const { data, error } = await supabase
      .from('customer_invoices')
      .insert([invoiceData])
      .select()
      .single();

    if (error) {
      console.error('Error creating invoice:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ invoice: data }, { status: 201 });
  } catch (error) {
    console.error('Error in POST invoice:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

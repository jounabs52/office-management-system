import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// GET - Fetch all invoices for the company
export async function GET(request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const companyId = session.companyId;

    const { data: invoices, error } = await supabase
      .from('sales_invoices')
      .select(`
        *,
        project:projects(id, name)
      `)
      .eq('company_id', companyId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ invoices }, { status: 200 });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create new invoice
export async function POST(request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const companyId = session.companyId;
    const body = await request.json();

    const {
      invoice_number,
      project_id,
      client_name,
      total_amount,
      discount,
      tax_amount,
      final_amount,
      paid_amount,
      remaining_amount,
      status,
      issue_date,
      due_date,
      notes,
      footer_text
    } = body;

    // Validate required fields
    if (!invoice_number || !client_name || !total_amount || !final_amount || !issue_date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check if invoice number already exists
    const { data: existingInvoice } = await supabase
      .from('sales_invoices')
      .select('id')
      .eq('invoice_number', invoice_number)
      .single();

    if (existingInvoice) {
      return NextResponse.json(
        { error: 'Invoice number already exists' },
        { status: 400 }
      );
    }

    // Create invoice
    const { data: invoice, error } = await supabase
      .from('sales_invoices')
      .insert([
        {
          company_id: companyId,
          invoice_number,
          project_id: project_id || null,
          client_name,
          total_amount: parseFloat(total_amount),
          discount: parseFloat(discount || 0),
          tax_amount: parseFloat(tax_amount || 0),
          final_amount: parseFloat(final_amount),
          paid_amount: parseFloat(paid_amount || 0),
          remaining_amount: parseFloat(remaining_amount),
          status: status || 'pending',
          issue_date,
          due_date: due_date || null,
          notes: notes || null,
          footer_text: footer_text || null
        }
      ])
      .select()
      .single();

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ invoice }, { status: 201 });
  } catch (error) {
    console.error('Error creating invoice:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

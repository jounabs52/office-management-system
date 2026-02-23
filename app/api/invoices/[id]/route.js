import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// GET - Fetch single invoice
export async function GET(request, context) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const { id } = params;
    const companyId = session.companyId;

    const { data: invoice, error } = await supabase
      .from('invoices')
      .select(`
        *,
        project:projects(id, name)
      `)
      .eq('id', id)
      .eq('company_id', companyId)
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    return NextResponse.json({ invoice }, { status: 200 });
  } catch (error) {
    console.error('Error fetching invoice:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update invoice
export async function PUT(request, context) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const { id } = params;
    const companyId = session.companyId;
    const body = await request.json();

    // First, check if invoice exists and belongs to company
    const { data: existingInvoice, error: fetchError } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', id)
      .eq('company_id', companyId)
      .single();

    if (fetchError || !existingInvoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    // Check if invoice can be edited (not fully paid)
    if (existingInvoice.status === 'paid') {
      return NextResponse.json(
        { error: 'Cannot edit a fully paid invoice' },
        { status: 400 }
      );
    }

    const {
      invoice_number,
      project_id,
      client_name,
      total_amount,
      discount,
      tax_amount,
      final_amount,
      remaining_amount,
      issue_date,
      due_date,
      notes,
      footer_text
    } = body;

    // Update invoice
    const { data: invoice, error } = await supabase
      .from('invoices')
      .update({
        invoice_number,
        project_id: project_id || null,
        client_name,
        total_amount: parseFloat(total_amount),
        discount: parseFloat(discount || 0),
        tax_amount: parseFloat(tax_amount || 0),
        final_amount: parseFloat(final_amount),
        remaining_amount: parseFloat(remaining_amount),
        status: parseFloat(remaining_amount) === 0 ? 'paid' :
                existingInvoice.paid_amount > 0 ? 'partial' : 'pending',
        issue_date,
        due_date: due_date || null,
        notes: notes || null,
        footer_text: footer_text || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('company_id', companyId)
      .select()
      .single();

    if (error) {
      console.error('Supabase error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ invoice }, { status: 200 });
  } catch (error) {
    console.error('Error updating invoice:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete invoice
export async function DELETE(request, context) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await context.params;
    const { id } = params;
    const companyId = session.companyId;

    // Check if invoice has payments
    const { data: payments } = await supabase
      .from('income')
      .select('id')
      .eq('invoice_id', id);

    if (payments && payments.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete invoice with payment records' },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', id)
      .eq('company_id', companyId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ message: 'Invoice deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Error deleting invoice:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

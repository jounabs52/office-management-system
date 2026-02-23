import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// GET - Fetch single payment
export async function GET(request, { params }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const { data: payment, error } = await supabase
      .from('payments')
      .select(`
        *,
        customers (
          id,
          name,
          business_name,
          email,
          phone
        )
      `)
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (error) {
      console.error('Error fetching payment:', error);
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    return NextResponse.json({ payment });
  } catch (error) {
    console.error('Error in GET /api/payments/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update payment
export async function PUT(request, { params }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();

    const {
      payment_date,
      customer_id,
      payment_method,
      transaction_id,
      bank_name,
      amount,
      description
    } = body;

    // Validate required fields
    if (!payment_date || !customer_id || !payment_method || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Update payment
    const { data: payment, error } = await supabase
      .from('payments')
      .update({
        payment_date,
        customer_id,
        payment_method,
        transaction_id: transaction_id || null,
        bank_name: bank_name || null,
        amount: parseFloat(amount),
        description: description || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('company_id', session.companyId)
      .select()
      .single();

    if (error) {
      console.error('Error updating payment:', error);
      return NextResponse.json(
        { error: 'Failed to update payment' },
        { status: 500 }
      );
    }

    return NextResponse.json({ payment });
  } catch (error) {
    console.error('Error in PUT /api/payments/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete payment
export async function DELETE(request, { params }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const { error } = await supabase
      .from('payments')
      .delete()
      .eq('id', id)
      .eq('company_id', session.companyId);

    if (error) {
      console.error('Error deleting payment:', error);
      return NextResponse.json(
        { error: 'Failed to delete payment' },
        { status: 500 }
      );
    }

    return NextResponse.json({ message: 'Payment deleted successfully' });
  } catch (error) {
    console.error('Error in DELETE /api/payments/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

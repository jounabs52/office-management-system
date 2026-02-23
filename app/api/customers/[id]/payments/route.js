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
      .from('customer_payments')
      .select(`
        *,
        subscription:subscription_id (product_name, frequency)
      `)
      .eq('company_id', companyId)
      .eq('customer_id', id)
      .order('payment_date', { ascending: false });

    if (error) {
      console.error('Error fetching payments:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ payments: data || [] }, { status: 200 });
  } catch (error) {
    console.error('Error in GET payments:', error);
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

    const paymentData = {
      company_id: companyId,
      customer_id: parseInt(id),
      subscription_id: body.subscription_id || null,
      invoice_id: body.invoice_id || null,
      amount: parseFloat(body.amount) || 0,
      currency: body.currency || 'PKR',
      status: body.status || 'succeeded',
      description: body.description,
      payment_type: body.payment_type || 'manual',
      payment_method: body.payment_method,
      payment_method_details: body.payment_method_details || {},
      transaction_id: body.transaction_id,
      payment_date: body.payment_date || new Date().toISOString(),
      metadata: body.metadata || {}
    };

    const { data, error } = await supabase
      .from('customer_payments')
      .insert([paymentData])
      .select()
      .single();

    if (error) {
      console.error('Error creating payment:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Update customer stats
    if (body.status === 'succeeded') {
      const { data: customer } = await supabase
        .from('customers')
        .select('total_spend, transaction_count, first_payment_date')
        .eq('id', id)
        .single();

      if (customer) {
        const newTotalSpend = (parseFloat(customer.total_spend) || 0) + parseFloat(body.amount);
        const newTransactionCount = (customer.transaction_count || 0) + 1;

        // Determine customer type based on spend and transactions
        let customerType = 'regular';
        if (newTransactionCount >= 5) customerType = 'repeat';
        if (newTotalSpend >= 100000) customerType = 'top';

        await supabase
          .from('customers')
          .update({
            total_spend: newTotalSpend,
            transaction_count: newTransactionCount,
            last_payment_date: new Date().toISOString(),
            first_payment_date: customer.first_payment_date || new Date().toISOString(),
            customer_type: customerType
          })
          .eq('id', id);
      }
    }

    return NextResponse.json({ payment: data }, { status: 201 });
  } catch (error) {
    console.error('Error in POST payment:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

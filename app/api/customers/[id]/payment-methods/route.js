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
      .from('customer_payment_methods')
      .select('*')
      .eq('company_id', companyId)
      .eq('customer_id', id)
      .eq('is_active', true)
      .order('is_default', { ascending: false });

    if (error) {
      console.error('Error fetching payment methods:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ paymentMethods: data || [] }, { status: 200 });
  } catch (error) {
    console.error('Error in GET payment methods:', error);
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

    // If this is set as default, unset other defaults first
    if (body.is_default) {
      await supabase
        .from('customer_payment_methods')
        .update({ is_default: false })
        .eq('company_id', companyId)
        .eq('customer_id', id);
    }

    const paymentMethodData = {
      company_id: companyId,
      customer_id: parseInt(id),
      type: body.type,
      card_brand: body.card_brand,
      card_last_four: body.card_last_four,
      card_exp_month: body.card_exp_month,
      card_exp_year: body.card_exp_year,
      bank_name: body.bank_name,
      account_last_four: body.account_last_four,
      wallet_type: body.wallet_type,
      wallet_number: body.wallet_number,
      is_default: body.is_default || false,
      is_active: true,
      billing_details: body.billing_details || {}
    };

    const { data, error } = await supabase
      .from('customer_payment_methods')
      .insert([paymentMethodData])
      .select()
      .single();

    if (error) {
      console.error('Error creating payment method:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ paymentMethod: data }, { status: 201 });
  } catch (error) {
    console.error('Error in POST payment method:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const companyId = session.companyId;

    // Fetch all customers for this company
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching customers:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ customers: data || [] }, { status: 200 });
  } catch (error) {
    console.error('Error in GET /api/customers:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const companyId = session.companyId;

    // Parse request body
    const body = await request.json();
    const {
      name,
      email,
      phone,
      address,
      business_name,
      customer_type,
      remarks
    } = body;

    // Validate required fields
    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Customer name is required' },
        { status: 400 }
      );
    }

    // Check if customer with same name already exists in this company
    const { data: existingCustomer } = await supabase
      .from('customers')
      .select('id')
      .eq('company_id', companyId)
      .ilike('name', name.trim())
      .single();

    if (existingCustomer) {
      return NextResponse.json(
        { error: `A customer with the name "${name.trim()}" already exists` },
        { status: 400 }
      );
    }

    // Check if customer with same email already exists in this company
    if (email) {
      const { data: existingEmail } = await supabase
        .from('customers')
        .select('id')
        .eq('company_id', companyId)
        .ilike('email', email.trim())
        .single();

      if (existingEmail) {
        return NextResponse.json(
          { error: `A customer with the email "${email.trim()}" already exists` },
          { status: 400 }
        );
      }
    }

    // Insert customer with new schema
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .insert([
        {
          company_id: companyId,
          name: name.trim(),
          email: email?.trim() || null,
          phone: phone?.trim() || null,
          address: address?.trim() || null,
          business_name: business_name?.trim() || null,
          customer_type: customer_type || 'regular',
          total_spend: 0,
          transaction_count: 0,
          payment_status: 'good_standing',
          customer_since: new Date().toISOString(),
          remarks: remarks?.trim() || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ])
      .select()
      .single();

    if (customerError) {
      console.error('Error creating customer:', customerError);
      return NextResponse.json({ error: customerError.message }, { status: 500 });
    }

    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/customers:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

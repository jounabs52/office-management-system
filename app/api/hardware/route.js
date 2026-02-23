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

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    let query = supabase
      .from('hardware')
      .select('*')
      .eq('company_id', session.companyId)
      .order('created_at', { ascending: false })
      .limit(1000); // Limit for performance

    if (status) {
      query = query.eq('status', status);
    }

    const { data: hardware, error } = await query;

    if (error) {
      console.error('Database error fetching hardware:', error);
      return NextResponse.json(
        { error: 'Failed to fetch hardware' },
        { status: 500 }
      );
    }

    return NextResponse.json({ hardware: hardware || [] }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=30, stale-while-revalidate=60',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to fetch hardware:', error);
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
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const body = await request.json();

    const {
      hardware_name,
      purchase_price,
      sale_price,
      remark,
      status = 'active'
    } = body;

    // Validation
    if (!hardware_name || !hardware_name.trim()) {
      return NextResponse.json(
        { error: 'Hardware name is required' },
        { status: 400 }
      );
    }

    if (purchase_price === undefined || purchase_price === null || purchase_price < 0) {
      return NextResponse.json(
        { error: 'Valid purchase price is required' },
        { status: 400 }
      );
    }

    if (sale_price === undefined || sale_price === null || sale_price < 0) {
      return NextResponse.json(
        { error: 'Valid sale price is required' },
        { status: 400 }
      );
    }

    // Create hardware record
    const hardwareData = {
      company_id: session.companyId,
      hardware_name: hardware_name.trim(),
      purchase_price: parseFloat(purchase_price),
      sale_price: parseFloat(sale_price),
      remark: remark ? remark.trim() : null,
      status
    };

    const { data: newHardware, error: insertError } = await supabase
      .from('hardware')
      .insert([hardwareData])
      .select()
      .single();

    if (insertError) {
      console.error('Database error creating hardware:', insertError);

      if (insertError.code === '23505') {
        return NextResponse.json(
          { error: 'Hardware with this name already exists' },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { error: 'Failed to create hardware' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message: 'Hardware created successfully',
        hardware: newHardware
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Failed to create hardware:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

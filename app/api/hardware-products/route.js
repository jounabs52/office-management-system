import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch all hardware products for the company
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
    const category = searchParams.get('category');
    const isActive = searchParams.get('is_active');

    let query = supabase
      .from('hardware_products')
      .select('*')
      .eq('company_id', session.companyId)
      .order('name', { ascending: true });

    if (category) {
      query = query.eq('category', category);
    }

    if (isActive !== null && isActive !== '') {
      query = query.eq('is_active', isActive === 'true');
    }

    const { data, error } = await query;

    if (error) {
      console.error('Database error fetching hardware products:', error);
      return NextResponse.json(
        { error: 'Failed to fetch hardware products' },
        { status: 500 }
      );
    }

    return NextResponse.json({ hardware_products: data || [] });
  } catch (error) {
    console.error('Error in GET /api/hardware-products:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new hardware product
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
      name,
      category,
      description,
      cost_price,
      selling_price,
      stock_quantity,
      is_active
    } = body;

    // Validate required fields
    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Hardware name is required' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('hardware_products')
      .insert([{
        company_id: session.companyId,
        name: name.trim(),
        category: category?.trim() || null,
        description: description?.trim() || null,
        cost_price: parseFloat(cost_price) || 0,
        selling_price: parseFloat(selling_price) || 0,
        stock_quantity: parseInt(stock_quantity) || 0,
        is_active: is_active !== false
      }])
      .select('*')
      .single();

    if (error) {
      console.error('Database error creating hardware:', error);
      return NextResponse.json(
        { error: error.message || 'Failed to create hardware' },
        { status: 500 }
      );
    }

    return NextResponse.json({ hardware: data }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/hardware-products:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

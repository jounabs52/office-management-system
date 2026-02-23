import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch all products for the company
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
      .from('projects')
      .select('*')
      .eq('company_id', session.companyId)
      .order('created_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    if (isActive !== null && isActive !== '') {
      query = query.eq('is_active', isActive === 'true');
    }

    const { data, error } = await query;

    if (error) {
      console.error('Database error fetching products:', error);
      return NextResponse.json(
        { error: 'Failed to fetch products' },
        { status: 500 }
      );
    }

    return NextResponse.json({ products: data || [] });
  } catch (error) {
    console.error('Error in GET /api/products:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new product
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
      description,
      category,
      monthly_price,
      yearly_price,
      lifetime_price,
      features,
      is_active
    } = body;

    // Validate required fields
    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Product name is required' },
        { status: 400 }
      );
    }

    // Check if product with same name already exists in this company
    const { data: existingProduct } = await supabase
      .from('projects')
      .select('id')
      .eq('company_id', session.companyId)
      .ilike('name', name.trim())
      .single();

    if (existingProduct) {
      return NextResponse.json(
        { error: `A product with the name "${name.trim()}" already exists` },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('projects')
      .insert([{
        company_id: session.companyId,
        name: name.trim(),
        description: description?.trim() || null,
        category: category || null,
        monthly_price: parseFloat(monthly_price) || 0,
        yearly_price: parseFloat(yearly_price) || 0,
        lifetime_price: parseFloat(lifetime_price) || 0,
        features: features || [],
        is_active: is_active !== false
      }])
      .select('*')
      .single();

    if (error) {
      console.error('Database error creating product:', error);
      return NextResponse.json(
        { error: 'Failed to create product' },
        { status: 500 }
      );
    }

    return NextResponse.json({ product: data }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/products:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

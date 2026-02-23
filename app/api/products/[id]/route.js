import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch a single product by ID
export async function GET(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const productId = parseInt(id);

    if (isNaN(productId)) {
      return NextResponse.json(
        { error: 'Invalid product ID' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', productId)
      .eq('company_id', session.companyId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Product not found' },
          { status: 404 }
        );
      }
      console.error('Database error fetching product:', error);
      return NextResponse.json(
        { error: 'Failed to fetch product' },
        { status: 500 }
      );
    }

    return NextResponse.json({ product: data }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in GET /api/products/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update a product
export async function PUT(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const productId = parseInt(id);

    if (isNaN(productId)) {
      return NextResponse.json(
        { error: 'Invalid product ID' },
        { status: 400 }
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

    const { data, error } = await supabase
      .from('products')
      .update({
        name: name.trim(),
        description: description?.trim() || null,
        category: category || null,
        monthly_price: parseFloat(monthly_price) || 0,
        yearly_price: parseFloat(yearly_price) || 0,
        lifetime_price: parseFloat(lifetime_price) || 0,
        features: features || [],
        is_active: is_active !== false
      })
      .eq('id', productId)
      .eq('company_id', session.companyId)
      .select('*')
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Product not found' },
          { status: 404 }
        );
      }
      console.error('Database error updating product:', error);
      return NextResponse.json(
        { error: 'Failed to update product' },
        { status: 500 }
      );
    }

    return NextResponse.json({ product: data }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in PUT /api/products/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete a product (soft delete if used in sales)
export async function DELETE(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const productId = parseInt(id);

    if (isNaN(productId)) {
      return NextResponse.json(
        { error: 'Invalid product ID' },
        { status: 400 }
      );
    }

    // Check if product is used in any sales
    const { data: saleItems, error: checkError } = await supabase
      .from('sale_items')
      .select('id')
      .eq('product_id', productId)
      .limit(1);

    if (checkError) {
      console.error('Error checking product references:', checkError);
      return NextResponse.json(
        { error: 'Failed to check product references' },
        { status: 500 }
      );
    }

    // If product is used in sales, soft delete (mark as inactive)
    if (saleItems && saleItems.length > 0) {
      const { data, error: updateError } = await supabase
        .from('products')
        .update({ is_active: false })
        .eq('id', productId)
        .eq('company_id', session.companyId)
        .select('*')
        .single();

      if (updateError) {
        console.error('Database error marking product as inactive:', updateError);
        return NextResponse.json(
          { error: 'Failed to delete product' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        message: 'Product marked as inactive (used in sales)',
        soft_delete: true,
        product: data
      }, {
        status: 200,
        headers: {
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Content-Type': 'application/json'
        }
      });
    }

    // If not used in sales, hard delete
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId)
      .eq('company_id', session.companyId);

    if (error) {
      console.error('Database error deleting product:', error);
      return NextResponse.json(
        { error: 'Failed to delete product' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'Product deleted successfully',
      soft_delete: false
    }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in DELETE /api/products/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const { id } = await params;

    const { data: hardware, error } = await supabase
      .from('hardware')
      .select('*')
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (error || !hardware) {
      console.error('Database error fetching hardware:', error);
      return NextResponse.json(
        { error: 'Hardware not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ hardware }, {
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

export async function PUT(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    const {
      hardware_name,
      purchase_price,
      sale_price,
      remark,
      status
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

    // Direct update - faster, single query
    const updateData = {
      hardware_name: hardware_name.trim(),
      purchase_price: parseFloat(purchase_price),
      sale_price: parseFloat(sale_price),
      remark: remark ? remark.trim() : null,
      status: status || 'active'
    };

    const { data: updatedHardware, error: updateError } = await supabase
      .from('hardware')
      .update(updateData)
      .eq('id', id)
      .eq('company_id', session.companyId)
      .select()
      .single();

    if (updateError) {
      console.error('Database error updating hardware:', updateError);

      // Check if it's a unique constraint violation
      if (updateError.code === '23505') {
        return NextResponse.json(
          { error: 'Hardware with this name already exists' },
          { status: 409 }
        );
      }

      // Check if record was not found (PGRST116 is PostgREST error for no rows)
      if (updateError.code === 'PGRST116' || updateError.message?.includes('0 rows')) {
        return NextResponse.json(
          { error: 'Hardware not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(
        { error: 'Failed to update hardware' },
        { status: 500 }
      );
    }

    // Check if no rows were updated
    if (!updatedHardware) {
      return NextResponse.json(
        { error: 'Hardware not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: 'Hardware updated successfully',
        hardware: updatedHardware
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Failed to update hardware:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Direct delete with company_id check - faster, single query
    const { error: deleteError, count } = await supabase
      .from('hardware')
      .delete({ count: 'exact' })
      .eq('id', id)
      .eq('company_id', session.companyId);

    if (deleteError) {
      console.error('Database error deleting hardware:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete hardware' },
        { status: 500 }
      );
    }

    // Check if any row was deleted
    if (count === 0) {
      return NextResponse.json(
        { error: 'Hardware not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: 'Hardware deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Failed to delete hardware:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

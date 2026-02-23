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

    const { data: service, error } = await supabase
      .from('services')
      .select('*')
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (error || !service) {
      console.error('Database error fetching service:', error);
      return NextResponse.json(
        { error: 'Service not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ service }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=30, stale-while-revalidate=60',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to fetch service:', error);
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
      service_name,
      category,
      features,
      monthly_price,
      semiannually_price,
      yearly_price,
      two_years_price,
      lifetime_price,
      custom_price,
      custom_duration,
      status
    } = body;

    // Validation
    if (!service_name || !service_name.trim()) {
      return NextResponse.json(
        { error: 'Service name is required' },
        { status: 400 }
      );
    }

    // Direct update - faster, single query
    const updateData = {
      service_name: service_name.trim(),
      category: category ? category.trim() : null,
      features: features || [],
      monthly_price: parseFloat(monthly_price) || 0,
      semiannually_price: parseFloat(semiannually_price) || 0,
      yearly_price: parseFloat(yearly_price) || 0,
      two_years_price: parseFloat(two_years_price) || 0,
      lifetime_price: parseFloat(lifetime_price) || 0,
      custom_price: parseFloat(custom_price) || 0,
      custom_duration: custom_duration ? custom_duration.trim() : null,
      status: status || 'active'
    };

    const { data: updatedService, error: updateError } = await supabase
      .from('services')
      .update(updateData)
      .eq('id', id)
      .eq('company_id', session.companyId)
      .select()
      .single();

    if (updateError) {
      console.error('Database error updating service:', updateError);

      // Check if it's a unique constraint violation
      if (updateError.code === '23505') {
        return NextResponse.json(
          { error: 'Service with this name already exists' },
          { status: 409 }
        );
      }

      // Check if record was not found
      if (updateError.code === 'PGRST116' || updateError.message?.includes('0 rows')) {
        return NextResponse.json(
          { error: 'Service not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(
        { error: 'Failed to update service' },
        { status: 500 }
      );
    }

    // Check if no rows were updated
    if (!updatedService) {
      return NextResponse.json(
        { error: 'Service not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: 'Service updated successfully',
        service: updatedService
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Failed to update service:', error);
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
      .from('services')
      .delete({ count: 'exact' })
      .eq('id', id)
      .eq('company_id', session.companyId);

    if (deleteError) {
      console.error('Database error deleting service:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete service' },
        { status: 500 }
      );
    }

    // Check if any row was deleted
    if (count === 0) {
      return NextResponse.json(
        { error: 'Service not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: 'Service deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Failed to delete service:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

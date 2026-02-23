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
    const category = searchParams.get('category');

    let query = supabase
      .from('services')
      .select('*')
      .eq('company_id', session.companyId)
      .order('created_at', { ascending: false })
      .limit(1000); // Limit for performance

    if (status) {
      query = query.eq('status', status);
    }

    if (category) {
      query = query.eq('category', category);
    }

    const { data: services, error } = await query;

    if (error) {
      console.error('Database error fetching services:', error);
      return NextResponse.json(
        { error: 'Failed to fetch services' },
        { status: 500 }
      );
    }

    return NextResponse.json({ services: services || [] }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=30, stale-while-revalidate=60',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to fetch services:', error);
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
      status = 'active'
    } = body;

    // Validation
    if (!service_name || !service_name.trim()) {
      return NextResponse.json(
        { error: 'Service name is required' },
        { status: 400 }
      );
    }

    // Create service record
    const serviceData = {
      company_id: session.companyId,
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
      status
    };

    const { data: newService, error: insertError } = await supabase
      .from('services')
      .insert([serviceData])
      .select()
      .single();

    if (insertError) {
      console.error('Database error creating service:', insertError);

      if (insertError.code === '23505') {
        return NextResponse.json(
          { error: 'Service with this name already exists' },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { error: 'Failed to create service' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        message: 'Service created successfully',
        service: newService
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Failed to create service:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

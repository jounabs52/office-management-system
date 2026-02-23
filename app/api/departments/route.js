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
      .from('departments')
      .select(`
        id,
        name,
        code,
        head_id,
        description,
        status,
        created_at,
        updated_at
      `)
      .eq('company_id', session.companyId)
      .order('created_at', { ascending: false })
      .limit(1000); // Limit for performance

    if (status) {
      query = query.eq('status', status);
    }

    const { data: departments, error } = await query;

    if (error) {
      console.error('Database error fetching departments:', error);
      return NextResponse.json(
        { error: 'Failed to fetch departments' },
        { status: 500 }
      );
    }

    return NextResponse.json({ departments: departments || [] }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=30, stale-while-revalidate=60',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to fetch departments:', error);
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
      name,
      code,
      head_id,
      description,
      status
    } = body;

    if (!name) {
      return NextResponse.json(
        { error: 'Department name is required' },
        { status: 400 }
      );
    }

    // Check if department with same name already exists in this company
    const { data: existingDepartment } = await supabase
      .from('departments')
      .select('id')
      .eq('company_id', session.companyId)
      .ilike('name', name.trim())
      .single();

    if (existingDepartment) {
      return NextResponse.json(
        { error: `A department with the name "${name.trim()}" already exists` },
        { status: 400 }
      );
    }

    // Helper function to convert empty strings and undefined to null
    const toNullOrValue = (value) => {
      if (value === '' || value === undefined || value === null || value === 'undefined') {
        return null;
      }
      return value;
    };

    // Helper function to convert to integer or null
    const toIntOrNull = (value) => {
      const cleaned = toNullOrValue(value);
      if (cleaned === null) return null;
      const parsed = parseInt(cleaned);
      return isNaN(parsed) ? null : parsed;
    };

    const { data: department, error } = await supabase
      .from('departments')
      .insert({
        company_id: session.companyId,
        name: toNullOrValue(name),
        code: toNullOrValue(code),
        head_id: toIntOrNull(head_id),
        description: toNullOrValue(description),
        status: toNullOrValue(status) || 'active'
      })
      .select()
      .single();

    if (error) {
      console.error('Database error creating department:', error);
      return NextResponse.json(
        { error: 'Failed to create department', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ department }, { status: 201 });
  } catch (error) {
    console.error('Failed to create department:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

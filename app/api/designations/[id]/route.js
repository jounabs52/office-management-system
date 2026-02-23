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

    // Await params in Next.js 13+ App Router
    const { id } = await params;
    const designationId = parseInt(id);

    if (isNaN(designationId)) {
      return NextResponse.json(
        { error: 'Invalid designation ID' },
        { status: 400 }
      );
    }

    const { data: designation, error } = await supabase
      .from('designations')
      .select(`
        id,
        name,
        code,
        department_id,
        level,
        description,
        status,
        created_at,
        updated_at,
        departments:department_id (
          id,
          name
        )
      `)
      .eq('id', designationId)
      .eq('company_id', session.companyId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Designation not found' },
          { status: 404 }
        );
      }
      console.error('Database error fetching designation:', error);
      return NextResponse.json(
        { error: 'Failed to fetch designation' },
        { status: 500 }
      );
    }

    return NextResponse.json({ designation }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to fetch designation:', error);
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

    // Await params in Next.js 13+ App Router
    const { id } = await params;
    const designationId = parseInt(id);

    if (isNaN(designationId)) {
      return NextResponse.json(
        { error: 'Invalid designation ID' },
        { status: 400 }
      );
    }

    const body = await request.json();

    const {
      name,
      code,
      department_id,
      level,
      description,
      status
    } = body;

    if (!name) {
      return NextResponse.json(
        { error: 'Designation name is required' },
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

    const { data: designation, error } = await supabase
      .from('designations')
      .update({
        name: toNullOrValue(name),
        code: toNullOrValue(code),
        department_id: toIntOrNull(department_id),
        level: toNullOrValue(level),
        description: toNullOrValue(description),
        status: toNullOrValue(status) || 'active',
        updated_at: new Date().toISOString()
      })
      .eq('id', designationId)
      .eq('company_id', session.companyId)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Designation not found' },
          { status: 404 }
        );
      }
      console.error('Database error updating designation:', error);
      return NextResponse.json(
        { error: 'Failed to update designation', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ designation }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to update designation:', error);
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

    // Await params in Next.js 13+ App Router
    const { id } = await params;
    const designationId = parseInt(id);

    if (isNaN(designationId)) {
      return NextResponse.json(
        { error: 'Invalid designation ID' },
        { status: 400 }
      );
    }

    // Check if any employees are assigned to this designation
    const { data: employees, error: checkError } = await supabase
      .from('employees')
      .select('id')
      .eq('designation_id', designationId)
      .eq('company_id', session.companyId);

    if (checkError) {
      console.error('Error checking employees:', checkError);
      return NextResponse.json(
        { error: 'Failed to check designation usage' },
        { status: 500 }
      );
    }

    if (employees && employees.length > 0) {
      return NextResponse.json(
        { error: 'Cannot delete designation. It is assigned to one or more employees.' },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from('designations')
      .delete()
      .eq('id', designationId)
      .eq('company_id', session.companyId);

    if (error) {
      console.error('Database error deleting designation:', error);
      return NextResponse.json(
        { error: 'Failed to delete designation' },
        { status: 500 }
      );
    }

    return NextResponse.json({ message: 'Designation deleted successfully' }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to delete designation:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

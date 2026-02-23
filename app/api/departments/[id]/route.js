import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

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
    const departmentId = parseInt(id);

    if (isNaN(departmentId)) {
      return NextResponse.json(
        { error: 'Invalid department ID' },
        { status: 400 }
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
      .update({
        name: toNullOrValue(name),
        code: toNullOrValue(code),
        head_id: toIntOrNull(head_id),
        description: toNullOrValue(description),
        status: toNullOrValue(status) || 'active',
        updated_at: new Date().toISOString()
      })
      .eq('id', departmentId)
      .eq('company_id', session.companyId)
      .select()
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Department not found' },
          { status: 404 }
        );
      }
      console.error('Database error updating department:', error);
      return NextResponse.json(
        { error: 'Failed to update department', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ department }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to update department:', error);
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
    const departmentId = parseInt(id);

    if (isNaN(departmentId)) {
      return NextResponse.json(
        { error: 'Invalid department ID' },
        { status: 400 }
      );
    }

    // Check if department has employees
    const { count: employeeCount } = await supabase
      .from('employees')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', session.companyId)
      .eq('department_id', departmentId);

    if (employeeCount > 0) {
      return NextResponse.json(
        { error: 'Cannot delete department with assigned employees. Please reassign or remove employees first.' },
        { status: 400 }
      );
    }

    const { data: department, error } = await supabase
      .from('departments')
      .delete()
      .eq('id', departmentId)
      .eq('company_id', session.companyId)
      .select()
      .single();

    if (error) {
      console.error('Database error deleting department:', error);
      return NextResponse.json(
        { error: 'Failed to delete department', details: error.message },
        { status: 500 }
      );
    }

    if (!department) {
      return NextResponse.json(
        { error: 'Department not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: 'Department deleted successfully' }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to delete department:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

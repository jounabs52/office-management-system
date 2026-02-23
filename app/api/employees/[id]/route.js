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

    // Await params in Next.js 15
    const resolvedParams = await params;
    const { id } = resolvedParams;
    const body = await request.json();

    const {
      employee_id,
      title,
      first_name,
      last_name,
      gender,
      date_of_birth,
      phone,
      email,
      address,
      city,
      country,
      department_id,
      designation_id,
      date_of_joining,
      base_salary,
      allowances,
      deductions,
      id_type,
      id_number,
      status,
      remarks,
      picture_url,
      cv_url
    } = body;

    if (!first_name || !last_name) {
      return NextResponse.json(
        { error: 'First name and last name are required' },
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

    // Helper function to convert to float or default
    const toFloatOrDefault = (value, defaultValue = 0) => {
      const cleaned = toNullOrValue(value);
      if (cleaned === null) return defaultValue;
      const parsed = parseFloat(cleaned);
      return isNaN(parsed) ? defaultValue : parsed;
    };

    // Build update object conditionally
    const updateData = {
      employee_id: toNullOrValue(employee_id),
      title: toNullOrValue(title),
      first_name: toNullOrValue(first_name),
      last_name: toNullOrValue(last_name),
      gender: toNullOrValue(gender),
      date_of_birth: toNullOrValue(date_of_birth),
      phone: toNullOrValue(phone),
      email: toNullOrValue(email),
      address: toNullOrValue(address),
      city: toNullOrValue(city),
      country: toNullOrValue(country),
      department_id: toIntOrNull(department_id),
      designation_id: toIntOrNull(designation_id),
      date_of_joining: toNullOrValue(date_of_joining),
      base_salary: toFloatOrDefault(base_salary, 0),
      allowances: allowances || {},
      deductions: deductions || {},
      id_type: toNullOrValue(id_type),
      id_number: toNullOrValue(id_number),
      status: toNullOrValue(status) || 'active',
      remarks: toNullOrValue(remarks),
      picture_url: toNullOrValue(picture_url),
      cv_url: toNullOrValue(cv_url),
      updated_at: new Date().toISOString()
    };

    const { data: employee, error } = await supabase
      .from('employees')
      .update(updateData)
      .eq('id', id)
      .eq('company_id', session.companyId)
      .select(`
        *,
        departments(id, name),
        designations(id, name)
      `)
      .single();

    if (error) {
      console.error('Database error updating employee:', error);
      return NextResponse.json(
        { error: 'Failed to update employee', details: error.message },
        { status: 500 }
      );
    }

    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ employee }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to update employee:', error);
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

    // Await params in Next.js 15
    const resolvedParams = await params;
    const { id } = resolvedParams;

    // Convert id to integer
    const employeeId = parseInt(id);

    if (isNaN(employeeId)) {
      return NextResponse.json(
        { error: 'Invalid employee ID' },
        { status: 400 }
      );
    }

    const { data: employee, error } = await supabase
      .from('employees')
      .delete()
      .eq('id', employeeId)
      .eq('company_id', session.companyId)
      .select()
      .single();

    if (error) {
      console.error('Database error deleting employee:', error);
      return NextResponse.json(
        { error: 'Failed to delete employee', details: error.message },
        { status: 500 }
      );
    }

    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: 'Employee deleted successfully' }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to delete employee:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

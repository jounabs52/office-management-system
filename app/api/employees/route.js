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
    const department = searchParams.get('department');
    const designation = searchParams.get('designation');
    const status = searchParams.get('status');

    let query = supabase
      .from('employees')
      .select(`
        *,
        departments(id, name),
        designations(id, name)
      `)
      .eq('company_id', session.companyId)
      .order('created_at', { ascending: false })
      .limit(1000); // Limit for performance

    if (department) {
      query = query.eq('department_id', department);
    }

    if (designation) {
      query = query.eq('designation_id', designation);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data: employees, error } = await query;

    if (error) {
      console.error('Database error fetching employees:', error);
      return NextResponse.json(
        { error: 'Failed to fetch employees' },
        { status: 500 }
      );
    }

    return NextResponse.json({ employees: employees || [] }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=30, stale-while-revalidate=60',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to fetch employees:', error);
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

    if (!employee_id || !first_name || !last_name) {
      return NextResponse.json(
        { error: 'Employee ID, first name, and last name are required' },
        { status: 400 }
      );
    }

    // Check for duplicates in parallel for faster validation
    const duplicateChecks = [
      supabase
        .from('employees')
        .select('id')
        .eq('company_id', session.companyId)
        .ilike('employee_id', employee_id.trim())
        .single()
    ];

    if (email) {
      duplicateChecks.push(
        supabase
          .from('employees')
          .select('id')
          .eq('company_id', session.companyId)
          .ilike('email', email.trim())
          .single()
      );
    }

    const results = await Promise.all(duplicateChecks);
    const { data: existingEmployeeId } = results[0];

    if (existingEmployeeId) {
      return NextResponse.json(
        { error: `An employee with the ID "${employee_id.trim()}" already exists` },
        { status: 400 }
      );
    }

    if (email && results[1]) {
      const { data: existingEmail } = results[1];
      if (existingEmail) {
        return NextResponse.json(
          { error: `An employee with the email "${email.trim()}" already exists` },
          { status: 400 }
        );
      }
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

    const { data: employee, error } = await supabase
      .from('employees')
      .insert({
        company_id: session.companyId,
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
        cv_url: toNullOrValue(cv_url)
      })
      .select(`
        *,
        departments(id, name),
        designations(id, name)
      `)
      .single();

    if (error) {
      console.error('Database error creating employee:', error);
      return NextResponse.json(
        { error: 'Failed to create employee', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ employee }, { status: 201 });
  } catch (error) {
    console.error('Failed to create employee:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

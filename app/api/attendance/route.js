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
    const employee_id = searchParams.get('employee_id');
    const department_id = searchParams.get('department_id');
    const status = searchParams.get('status');
    const date_from = searchParams.get('date_from');
    const date_to = searchParams.get('date_to');
    const date = searchParams.get('date');

    let query = supabase
      .from('attendance')
      .select(`
        *,
        employees(
          id,
          employee_id,
          first_name,
          last_name,
          email,
          phone,
          departments(id, name),
          designations(id, name)
        )
      `)
      .eq('company_id', session.companyId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1000); // Limit for performance

    if (employee_id) {
      query = query.eq('employee_id', employee_id);
    }

    if (department_id) {
      query = query.eq('employees.department_id', department_id);
    }

    if (status) {
      query = query.eq('status', status);
    }

    if (date) {
      query = query.eq('date', date);
    } else {
      if (date_from) {
        query = query.gte('date', date_from);
      }
      if (date_to) {
        query = query.lte('date', date_to);
      }
    }

    const { data: attendance, error } = await query;

    if (error) {
      console.error('Database error fetching attendance:', error);
      return NextResponse.json(
        { error: 'Failed to fetch attendance records' },
        { status: 500 }
      );
    }

    // Filter out records where employee doesn't match department filter (for joined tables)
    let filteredAttendance = attendance || [];
    if (department_id) {
      filteredAttendance = filteredAttendance.filter(
        record => record.employees?.departments?.id === parseInt(department_id)
      );
    }

    return NextResponse.json({ attendance: filteredAttendance }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=30, stale-while-revalidate=60',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to fetch attendance:', error);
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
      date,
      check_in_time,
      break_start_time,
      break_end_time,
      check_out_time,
      arrival_status,
      status,
      remarks
    } = body;

    if (!employee_id || !date) {
      return NextResponse.json(
        { error: 'Employee and date are required' },
        { status: 400 }
      );
    }

    // Check if attendance record already exists for this employee and date
    const { data: existingRecord } = await supabase
      .from('attendance')
      .select('id')
      .eq('company_id', session.companyId)
      .eq('employee_id', employee_id)
      .eq('date', date)
      .single();

    if (existingRecord) {
      return NextResponse.json(
        { error: 'Attendance record already exists for this employee on this date' },
        { status: 400 }
      );
    }

    // Helper function to convert empty strings to null
    const toNullOrValue = (value) => {
      if (value === '' || value === undefined || value === null) {
        return null;
      }
      return value;
    };

    // Calculate total hours and extra hours
    let total_hours = null;
    let extra_hours = 0;
    const standardHours = 8; // Standard working hours

    if (check_in_time && check_out_time) {
      const checkIn = new Date(check_in_time);
      const checkOut = new Date(check_out_time);
      let breakDuration = 0;

      if (break_start_time && break_end_time) {
        const breakStart = new Date(break_start_time);
        const breakEnd = new Date(break_end_time);
        breakDuration = (breakEnd - breakStart) / (1000 * 60 * 60); // hours
      }

      total_hours = ((checkOut - checkIn) / (1000 * 60 * 60)) - breakDuration;
      total_hours = Math.round(total_hours * 100) / 100; // Round to 2 decimal places

      if (total_hours > standardHours) {
        extra_hours = Math.round((total_hours - standardHours) * 100) / 100;
      }
    }

    const { data: attendance, error } = await supabase
      .from('attendance')
      .insert({
        company_id: session.companyId,
        employee_id: parseInt(employee_id),
        date,
        check_in_time: toNullOrValue(check_in_time),
        break_start_time: toNullOrValue(break_start_time),
        break_end_time: toNullOrValue(break_end_time),
        check_out_time: toNullOrValue(check_out_time),
        arrival_status: toNullOrValue(arrival_status),
        total_hours,
        extra_hours,
        status: status || 'present',
        remarks: toNullOrValue(remarks)
      })
      .select(`
        *,
        employees(
          id,
          employee_id,
          first_name,
          last_name,
          email,
          phone,
          departments(id, name),
          designations(id, name)
        )
      `)
      .single();

    if (error) {
      console.error('Database error creating attendance:', error);
      return NextResponse.json(
        { error: 'Failed to create attendance record', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ attendance }, { status: 201 });
  } catch (error) {
    console.error('Failed to create attendance:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

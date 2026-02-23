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

    // Await params in Next.js 15
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const { data: attendance, error } = await supabase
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
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (error) {
      console.error('Database error fetching attendance:', error);
      return NextResponse.json(
        { error: 'Attendance record not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ attendance }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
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
      date,
      check_in_time,
      break_start_time,
      break_end_time,
      check_out_time,
      arrival_status,
      status,
      remarks
    } = body;

    // Verify the record exists and belongs to the company
    const { data: existingRecord } = await supabase
      .from('attendance')
      .select('id')
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (!existingRecord) {
      return NextResponse.json(
        { error: 'Attendance record not found' },
        { status: 404 }
      );
    }

    // Check if changing date/employee would create a duplicate
    if (employee_id && date) {
      const { data: duplicateRecord } = await supabase
        .from('attendance')
        .select('id')
        .eq('company_id', session.companyId)
        .eq('employee_id', employee_id)
        .eq('date', date)
        .neq('id', id)
        .single();

      if (duplicateRecord) {
        return NextResponse.json(
          { error: 'Attendance record already exists for this employee on this date' },
          { status: 400 }
        );
      }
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
    const standardHours = 8;

    if (check_in_time && check_out_time) {
      const checkIn = new Date(check_in_time);
      const checkOut = new Date(check_out_time);
      let breakDuration = 0;

      if (break_start_time && break_end_time) {
        const breakStart = new Date(break_start_time);
        const breakEnd = new Date(break_end_time);
        breakDuration = (breakEnd - breakStart) / (1000 * 60 * 60);
      }

      total_hours = ((checkOut - checkIn) / (1000 * 60 * 60)) - breakDuration;
      total_hours = Math.round(total_hours * 100) / 100;

      if (total_hours > standardHours) {
        extra_hours = Math.round((total_hours - standardHours) * 100) / 100;
      }
    }

    const updateData = {
      check_in_time: toNullOrValue(check_in_time),
      break_start_time: toNullOrValue(break_start_time),
      break_end_time: toNullOrValue(break_end_time),
      check_out_time: toNullOrValue(check_out_time),
      arrival_status: toNullOrValue(arrival_status),
      total_hours,
      extra_hours,
      status: status || 'present',
      remarks: toNullOrValue(remarks),
      updated_at: new Date().toISOString()
    };

    // Only update employee_id and date if provided
    if (employee_id) updateData.employee_id = parseInt(employee_id);
    if (date) updateData.date = date;

    const { data: attendance, error } = await supabase
      .from('attendance')
      .update(updateData)
      .eq('id', id)
      .eq('company_id', session.companyId)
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
      console.error('Database error updating attendance:', error);
      return NextResponse.json(
        { error: 'Failed to update attendance record', details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({ attendance }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to update attendance:', error);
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

    // Verify the record exists and belongs to the company
    const { data: existingRecord } = await supabase
      .from('attendance')
      .select('id')
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (!existingRecord) {
      return NextResponse.json(
        { error: 'Attendance record not found' },
        { status: 404 }
      );
    }

    const { error } = await supabase
      .from('attendance')
      .delete()
      .eq('id', id)
      .eq('company_id', session.companyId);

    if (error) {
      console.error('Database error deleting attendance:', error);
      return NextResponse.json(
        { error: 'Failed to delete attendance record' },
        { status: 500 }
      );
    }

    return NextResponse.json({ message: 'Attendance record deleted successfully' }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Failed to delete attendance:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

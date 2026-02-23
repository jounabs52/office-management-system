import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch all payroll records for the logged-in company
export async function GET(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    // Get query parameters for filtering
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month');
    const year = searchParams.get('year');
    const status = searchParams.get('status');
    const employeeId = searchParams.get('employee_id');

    let query = supabase
      .from('payroll')
      .select(`
        *,
        employees:employee_id (
          id,
          first_name,
          last_name,
          email,
          employee_id,
          base_salary,
          departments:department_id (
            id,
            name
          ),
          designations:designation_id (
            id,
            name
          )
        )
      `)
      .eq('company_id', session.companyId)
      .order('created_at', { ascending: false })
      .limit(1000); // Limit for performance

    // Apply filters if provided
    if (month) query = query.eq('month', parseInt(month));
    if (year) query = query.eq('year', parseInt(year));
    if (status) query = query.eq('status', status);
    if (employeeId) query = query.eq('employee_id', parseInt(employeeId));

    const { data, error } = await query;

    if (error) {
      console.error('Database error fetching payroll:', error);
      return NextResponse.json(
        { error: 'Failed to fetch payroll records' },
        { status: 500 }
      );
    }

    return NextResponse.json({ payroll: data || [] }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=30, stale-while-revalidate=60',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in GET /api/payroll:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new payroll record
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
      month,
      year,
      base_salary,
      allowances,
      deductions,
      overtime_hours,
      overtime_rate,
      bonus,
      working_days,
      present_days,
      absent_days,
      late_days,
      payment_method,
      remarks
    } = body;

    // Validation
    if (!employee_id || !month || !year || base_salary === undefined) {
      return NextResponse.json(
        { error: 'Employee, month, year, and base salary are required' },
        { status: 400 }
      );
    }

    // Validate month and year
    if (month < 1 || month > 12) {
      return NextResponse.json(
        { error: 'Month must be between 1 and 12' },
        { status: 400 }
      );
    }

    if (year < 2000 || year > 2100) {
      return NextResponse.json(
        { error: 'Invalid year' },
        { status: 400 }
      );
    }

    // Check if payroll already exists for this employee/month/year
    const { data: existingPayroll } = await supabase
      .from('payroll')
      .select('id')
      .eq('company_id', session.companyId)
      .eq('employee_id', parseInt(employee_id))
      .eq('month', parseInt(month))
      .eq('year', parseInt(year))
      .single();

    if (existingPayroll) {
      return NextResponse.json(
        { error: 'Payroll already exists for this employee for the selected month/year' },
        { status: 400 }
      );
    }

    // Calculate payroll amounts
    const baseSalaryAmount = parseFloat(base_salary) || 0;
    const allowancesObj = allowances || {};
    const deductionsObj = deductions || {};
    const overtimeHours = parseFloat(overtime_hours) || 0;
    const overtimeRatePerHour = parseFloat(overtime_rate) || 0;
    const bonusAmount = parseFloat(bonus) || 0;

    // Calculate total allowances
    const totalAllowances = Object.values(allowancesObj).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

    // Calculate total deductions
    const totalDeductions = Object.values(deductionsObj).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

    // Calculate overtime amount
    const overtimeAmount = overtimeHours * overtimeRatePerHour;

    // Calculate gross salary (base + allowances + overtime + bonus)
    const grossSalary = baseSalaryAmount + totalAllowances + overtimeAmount + bonusAmount;

    // Calculate net salary (gross - deductions)
    const netSalary = grossSalary - totalDeductions;

    // Prepare payroll data
    const payrollData = {
      company_id: session.companyId,
      employee_id: parseInt(employee_id),
      month: parseInt(month),
      year: parseInt(year),
      base_salary: baseSalaryAmount,
      allowances: allowancesObj,
      deductions: deductionsObj,
      overtime_hours: overtimeHours,
      overtime_amount: overtimeAmount,
      bonus: bonusAmount,
      gross_salary: grossSalary,
      total_deductions: totalDeductions,
      net_salary: netSalary,
      total_hours: null, // Can be calculated from attendance if needed
      working_days: parseInt(working_days) || null,
      present_days: parseInt(present_days) || null,
      absent_days: parseInt(absent_days) || null,
      late_days: parseInt(late_days) || null,
      status: 'pending',
      payment_method: payment_method || null,
      remarks: remarks?.trim() || null
    };

    const { data, error } = await supabase
      .from('payroll')
      .insert([payrollData])
      .select(`
        *,
        employees:employee_id (
          id,
          first_name,
          last_name,
          email,
          employee_id,
          departments:department_id (
            id,
            name
          ),
          designations:designation_id (
            id,
            name
          )
        )
      `)
      .single();

    if (error) {
      console.error('Database error creating payroll:', error);
      return NextResponse.json(
        { error: 'Failed to create payroll record' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { payroll: data, message: 'Payroll created successfully' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error in POST /api/payroll:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

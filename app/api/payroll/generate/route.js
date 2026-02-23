import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// POST - Generate payroll for all employees for a specific month/year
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
    const { month, year, department_id } = body;

    // Validation
    if (!month || !year) {
      return NextResponse.json(
        { error: 'Month and year are required' },
        { status: 400 }
      );
    }

    if (month < 1 || month > 12) {
      return NextResponse.json(
        { error: 'Month must be between 1 and 12' },
        { status: 400 }
      );
    }

    // Fetch all active employees
    let employeesQuery = supabase
      .from('employees')
      .select('*')
      .eq('company_id', session.companyId)
      .eq('status', 'active');

    if (department_id) {
      employeesQuery = employeesQuery.eq('department_id', parseInt(department_id));
    }

    const { data: employees, error: employeesError } = await employeesQuery;

    if (employeesError) {
      console.error('Error fetching employees:', employeesError);
      return NextResponse.json(
        { error: 'Failed to fetch employees' },
        { status: 500 }
      );
    }

    if (!employees || employees.length === 0) {
      return NextResponse.json(
        { error: 'No active employees found' },
        { status: 400 }
      );
    }

    // Check for existing payroll records for this month/year
    const { data: existingPayroll } = await supabase
      .from('payroll')
      .select('employee_id')
      .eq('company_id', session.companyId)
      .eq('month', parseInt(month))
      .eq('year', parseInt(year));

    const existingEmployeeIds = new Set(existingPayroll?.map(p => p.employee_id) || []);

    // Calculate working days in the month
    const daysInMonth = new Date(year, month, 0).getDate();
    let workingDays = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const dayOfWeek = date.getDay();
      // Assuming Monday-Saturday are working days (0 = Sunday, 6 = Saturday)
      if (dayOfWeek !== 0) {
        workingDays++;
      }
    }

    // Get attendance data for the month
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;

    const { data: attendanceData } = await supabase
      .from('attendance')
      .select('*')
      .eq('company_id', session.companyId)
      .gte('date', startDate)
      .lte('date', endDate);

    // Group attendance by employee
    const attendanceByEmployee = {};
    attendanceData?.forEach(record => {
      if (!attendanceByEmployee[record.employee_id]) {
        attendanceByEmployee[record.employee_id] = {
          present: 0,
          absent: 0,
          late: 0,
          totalHours: 0,
          overtimeHours: 0
        };
      }

      const emp = attendanceByEmployee[record.employee_id];
      if (record.status === 'present' || record.status === 'half_day') {
        emp.present++;
        if (record.arrival_status === 'late' || record.arrival_status === 'very_late') {
          emp.late++;
        }
      } else if (record.status === 'absent') {
        emp.absent++;
      }

      emp.totalHours += parseFloat(record.total_hours) || 0;
      emp.overtimeHours += parseFloat(record.extra_hours) || 0;
    });

    // Generate payroll for each employee
    const payrollRecords = [];
    const skippedEmployees = [];

    for (const employee of employees) {
      // Skip if payroll already exists
      if (existingEmployeeIds.has(employee.id)) {
        skippedEmployees.push({
          id: employee.id,
          name: `${employee.first_name} ${employee.last_name}`,
          reason: 'Payroll already exists'
        });
        continue;
      }

      const attendance = attendanceByEmployee[employee.id] || {
        present: 0,
        absent: 0,
        late: 0,
        totalHours: 0,
        overtimeHours: 0
      };

      const baseSalary = parseFloat(employee.base_salary) || 0;
      const allowances = employee.allowances || {};
      const deductions = employee.deductions || {};

      // Calculate total allowances
      const totalAllowances = Object.values(allowances).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

      // Calculate total deductions
      const totalDeductions = Object.values(deductions).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

      // Calculate overtime (assume overtime rate is 1.5x hourly rate)
      const hourlyRate = baseSalary / (workingDays * 8); // 8 hours per day
      const overtimeRate = hourlyRate * 1.5;
      const overtimeAmount = attendance.overtimeHours * overtimeRate;

      // Calculate gross and net salary
      const grossSalary = baseSalary + totalAllowances + overtimeAmount;
      const netSalary = grossSalary - totalDeductions;

      const payrollData = {
        company_id: session.companyId,
        employee_id: employee.id,
        month: parseInt(month),
        year: parseInt(year),
        base_salary: baseSalary,
        allowances: allowances,
        deductions: deductions,
        overtime_hours: attendance.overtimeHours,
        overtime_amount: overtimeAmount,
        bonus: 0,
        gross_salary: grossSalary,
        total_deductions: totalDeductions,
        net_salary: netSalary,
        total_hours: attendance.totalHours || null,
        working_days: workingDays,
        present_days: attendance.present,
        absent_days: attendance.absent,
        late_days: attendance.late,
        status: 'pending',
        payment_method: null,
        remarks: null
      };

      payrollRecords.push(payrollData);
    }

    if (payrollRecords.length === 0) {
      return NextResponse.json({
        message: 'No new payroll records to generate',
        skipped: skippedEmployees,
        generated: 0
      });
    }

    // Insert all payroll records
    const { data: insertedPayroll, error: insertError } = await supabase
      .from('payroll')
      .insert(payrollRecords)
      .select(`
        *,
        employees:employee_id (
          id,
          first_name,
          last_name,
          employee_id,
          departments:department_id (
            id,
            name
          )
        )
      `);

    if (insertError) {
      console.error('Database error generating payroll:', insertError);
      return NextResponse.json(
        { error: 'Failed to generate payroll records' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: `Successfully generated ${insertedPayroll.length} payroll records`,
      payroll: insertedPayroll,
      skipped: skippedEmployees,
      generated: insertedPayroll.length
    }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/payroll/generate:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

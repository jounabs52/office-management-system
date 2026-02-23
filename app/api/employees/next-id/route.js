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

    // Fetch settings and employees in parallel for faster execution
    const [settingsResult, employeesResult] = await Promise.all([
      supabase
        .from('settings')
        .select('key, value')
        .eq('company_id', session.companyId)
        .eq('category', 'employee_hr')
        .in('key', ['employee_id_format', 'employee_id_start', 'auto_generate_employee_id']),
      supabase
        .from('employees')
        .select('employee_id')
        .eq('company_id', session.companyId)
        .order('id', { ascending: false })
        .limit(100) // Get last 100 to find highest number
    ]);

    const settings = {};
    if (settingsResult.data) {
      settingsResult.data.forEach(setting => {
        settings[setting.key] = setting.value;
      });
    }

    // Check if auto-generate is enabled
    if (!settings.auto_generate_employee_id) {
      return NextResponse.json({ nextId: '', autoGenerate: false });
    }

    const employees = employeesResult.data;

    let maxNumber = 0;
    const format = settings.employee_id_format || 'EMP-####';

    if (employees && employees.length > 0) {
      // Extract numbers from existing employee IDs that match the format
      employees.forEach(emp => {
        if (emp.employee_id) {
          // Extract numeric part from employee ID
          const numMatch = emp.employee_id.match(/\d+/);
          if (numMatch) {
            const num = parseInt(numMatch[0]);
            if (num > maxNumber) {
              maxNumber = num;
            }
          }
        }
      });
    }

    // Generate next ID
    const startNumber = parseInt(settings.employee_id_start) || 1;
    const nextNumber = Math.max(maxNumber + 1, startNumber);

    // Replace #### with the number, padding with zeros
    const hashCount = (format.match(/#/g) || []).length;
    const paddedNumber = String(nextNumber).padStart(hashCount, '0');
    const nextId = format.replace(/##+/g, paddedNumber);

    return NextResponse.json({
      nextId,
      autoGenerate: true,
      lastNumber: maxNumber
    }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=10, stale-while-revalidate=30',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });

  } catch (error) {
    console.error('Failed to generate next employee ID:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

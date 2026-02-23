import { NextResponse } from "next/server";
import supabase from "@/lib/db";
import { getSession } from "@/lib/auth";

/* ===========================
   GET – Fetch single payroll
=========================== */
export async function GET(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json({ error: "Unauthorized - Please log in" }, { status: 401 });
    }

    const { id } = await params;

    const { data, error } = await supabase
      .from("payroll")
      .select(
        `
        *,
        employees:employee_id (
          id,
          first_name,
          last_name,
          email,
          employee_id,
          phone,
          base_salary,
          departments:department_id ( id, name ),
          designations:designation_id ( id, name )
        )
      `
      )
      .eq("id", id)
      .eq("company_id", session.companyId)
      .maybeSingle();

    if (error) {
      console.error("Database error fetching payroll:", error);
      return NextResponse.json(
        { error: "Failed to fetch payroll record" },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Payroll record not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ payroll: data }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (err) {
    console.error("GET /api/payroll/[id] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ===========================
   PUT – Update payroll
=========================== */
export async function PUT(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json({ error: "Unauthorized - Please log in" }, { status: 401 });
    }

    const { id } = await params;

    const { data: existingPayroll } = await supabase
      .from("payroll")
      .select("id, status")
      .eq("id", id)
      .eq("company_id", session.companyId)
      .maybeSingle();

    if (!existingPayroll) {
      return NextResponse.json(
        { error: "Payroll record not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      base_salary,
      allowances,
      deductions,
      overtime_hours,
      overtime_amount,
      bonus,
      working_days,
      present_days,
      absent_days,
      late_days,
      total_hours,
      payment_method,
      transaction_id,
      payment_date,
      status,
      remarks,
    } = body;

    // ---- Calculations ----
    const baseSalaryAmount = parseFloat(base_salary) || 0;
    const allowancesObj = allowances || {};
    const deductionsObj = deductions || {};
    const overtimeHours = parseFloat(overtime_hours) || 0;
    const overtimeAmountValue = parseFloat(overtime_amount) || 0;
    const bonusAmount = parseFloat(bonus) || 0;

    const totalAllowances = Object.values(allowancesObj).reduce(
      (sum, val) => sum + (parseFloat(val) || 0),
      0
    );

    const totalDeductions = Object.values(deductionsObj).reduce(
      (sum, val) => sum + (parseFloat(val) || 0),
      0
    );

    const grossSalary =
      baseSalaryAmount + totalAllowances + overtimeAmountValue + bonusAmount;
    const netSalary = grossSalary - totalDeductions;

    const updateData = {
      base_salary: baseSalaryAmount,
      allowances: allowancesObj,
      deductions: deductionsObj,
      overtime_hours: overtimeHours,
      overtime_amount: overtimeAmountValue,
      bonus: bonusAmount,
      gross_salary: grossSalary,
      total_deductions: totalDeductions,
      net_salary: netSalary,
      total_hours: parseFloat(total_hours) || null,
      working_days: parseInt(working_days) || null,
      present_days: parseInt(present_days) || null,
      absent_days: parseInt(absent_days) || null,
      late_days: parseInt(late_days) || null,
      updated_at: new Date().toISOString(),
    };

    if (payment_method !== undefined)
      updateData.payment_method = payment_method;
    if (transaction_id !== undefined)
      updateData.transaction_id = transaction_id;
    if (payment_date !== undefined) updateData.payment_date = payment_date;
    if (status !== undefined) updateData.status = status;
    if (remarks !== undefined) updateData.remarks = remarks?.trim() || null;

    const { data, error } = await supabase
      .from("payroll")
      .update(updateData)
      .eq("id", id)
      .eq("company_id", session.companyId)
      .select(
        `
        *,
        employees:employee_id (
          id,
          first_name,
          last_name,
          email,
          employee_id,
          departments:department_id ( id, name ),
          designations:designation_id ( id, name )
        )
      `
      )
      .single();

    if (error) {
      console.error("Database error updating payroll:", error);
      return NextResponse.json(
        { error: "Failed to update payroll record" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      payroll: data,
      message: "Payroll updated successfully",
    }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (err) {
    console.error("PUT /api/payroll/[id] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ===========================
   DELETE – Delete payroll
=========================== */
export async function DELETE(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json({ error: "Unauthorized - Please log in" }, { status: 401 });
    }

    const { id } = await params;

    const { data: payroll } = await supabase
      .from("payroll")
      .select("id, status")
      .eq("id", id)
      .eq("company_id", session.companyId)
      .maybeSingle();

    if (!payroll) {
      return NextResponse.json(
        { error: "Payroll record not found" },
        { status: 404 }
      );
    }

    if (payroll.status === "paid") {
      return NextResponse.json(
        { error: "Cannot delete a paid payroll record" },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("payroll")
      .delete()
      .eq("id", id)
      .eq("company_id", session.companyId);

    if (error) {
      console.error("Database error deleting payroll:", error);
      return NextResponse.json(
        { error: "Failed to delete payroll record" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: "Payroll record deleted successfully",
    }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (err) {
    console.error("DELETE /api/payroll/[id] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

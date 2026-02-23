import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch customer balance (from sales and payments)
export async function GET(request, { params }) {
  try {
    const session = await getSession();
    if (!session || !session.companyId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const companyId = session.companyId;

    // Fetch customer, sales, and payments in parallel for speed
    const [customerResult, salesResult, paymentsResult] = await Promise.all([
      // Get customer details
      supabase
        .from('customers')
        .select('id, name, business_name')
        .eq('id', id)
        .eq('company_id', companyId)
        .single(),

      // Get all sales for this customer with details
      supabase
        .from('sales')
        .select('id, sale_id, total_amount, payment_status, created_at')
        .eq('customer_id', id)
        .eq('company_id', companyId)
        .order('created_at', { ascending: false }),

      // Get total payments made by this customer
      supabase
        .from('payments')
        .select('amount')
        .eq('customer_id', id)
        .eq('company_id', companyId)
    ]);

    // Check customer
    if (customerResult.error || !customerResult.data) {
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 });
    }

    const customer = customerResult.data;
    const sales = salesResult.data || [];
    const payments = paymentsResult.data || [];

    // Calculate total sales amount
    const totalSales = sales.reduce((sum, sale) => {
      return sum + (parseFloat(sale.total_amount) || 0);
    }, 0);

    // Calculate total payments made
    const totalPaid = payments.reduce((sum, payment) => {
      return sum + (parseFloat(payment.amount) || 0);
    }, 0);

    // Calculate outstanding balance (sales - payments)
    const outstandingBalance = totalSales - totalPaid;

    // Sort sales by created_at ascending (oldest first) for FIFO allocation
    const sortedSales = [...sales].sort((a, b) =>
      new Date(a.created_at) - new Date(b.created_at)
    );

    // Allocate payments to sales (FIFO - oldest first)
    let remainingPayment = totalPaid;
    const salesList = sortedSales.map(sale => {
      const saleAmount = parseFloat(sale.total_amount) || 0;
      let paidAmount = 0;
      let calculatedStatus = 'pending';

      if (remainingPayment > 0) {
        if (remainingPayment >= saleAmount) {
          // Fully paid
          paidAmount = saleAmount;
          remainingPayment -= saleAmount;
          calculatedStatus = 'paid';
        } else {
          // Partially paid
          paidAmount = remainingPayment;
          remainingPayment = 0;
          calculatedStatus = 'partial';
        }
      }

      return {
        id: sale.id,
        invoice_number: sale.sale_id, // Use sale_id as invoice number
        sale_date: sale.created_at, // Use created_at as sale date
        amount: saleAmount,
        paid_amount: paidAmount,
        payment_status: calculatedStatus
      };
    }).reverse(); // Reverse to show newest first in display

    // Count unpaid sales based on calculated status
    const unpaidSalesCount = salesList.filter(s =>
      s.payment_status === 'pending' || s.payment_status === 'partial'
    ).length;

    return NextResponse.json({
      customer_id: customer.id,
      customer_name: customer.name,
      business_name: customer.business_name,
      total_sales: totalSales,
      total_paid: totalPaid,
      outstanding_balance: Math.max(0, outstandingBalance), // Ensure non-negative
      unpaid_sales_count: unpaidSalesCount,
      sales: salesList // Include individual sales
    }, { status: 200 });

  } catch (error) {
    console.error('Error in GET customer balance:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

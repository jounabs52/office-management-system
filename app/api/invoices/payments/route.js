import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// POST - Record payment for an invoice
export async function POST(request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const companyId = session.companyId;
    const body = await request.json();

    const {
      invoice_id,
      amount,
      payment_method,
      payment_date,
      transaction_id,
      bank_name,
      remarks,
      client_name,
      income_type,
      status
    } = body;

    // Validate required fields
    if (!invoice_id || !amount || !payment_method || !payment_date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Fetch invoice to validate and update
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', invoice_id)
      .eq('company_id', companyId)
      .single();

    if (invoiceError || !invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const paymentAmount = parseFloat(amount);
    const remainingAmount = parseFloat(invoice.remaining_amount);

    // Validate payment amount
    if (paymentAmount <= 0) {
      return NextResponse.json(
        { error: 'Payment amount must be greater than zero' },
        { status: 400 }
      );
    }

    if (paymentAmount > remainingAmount) {
      return NextResponse.json(
        { error: 'Payment amount exceeds remaining balance' },
        { status: 400 }
      );
    }

    // Calculate new amounts
    const newPaidAmount = parseFloat(invoice.paid_amount) + paymentAmount;
    const newRemainingAmount = parseFloat(invoice.final_amount) - newPaidAmount;
    const newStatus = newRemainingAmount === 0 ? 'paid' : 'partial';

    // Create income record (payment)
    const { data: payment, error: paymentError } = await supabase
      .from('income')
      .insert([
        {
          company_id: companyId,
          invoice_id,
          client_name: client_name || invoice.client_name,
          income_type: income_type || 'project_payment',
          payment_method,
          amount: paymentAmount,
          transaction_id: transaction_id || null,
          bank_name: bank_name || null,
          payment_date,
          status: status || 'paid',
          remarks: remarks || null
        }
      ])
      .select()
      .single();

    if (paymentError) {
      console.error('Payment creation error:', paymentError);
      return NextResponse.json(
        { error: paymentError.message },
        { status: 500 }
      );
    }

    // Update invoice with new amounts and status
    const { data: updatedInvoice, error: updateError } = await supabase
      .from('invoices')
      .update({
        paid_amount: newPaidAmount,
        remaining_amount: newRemainingAmount,
        status: newStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', invoice_id)
      .eq('company_id', companyId)
      .select()
      .single();

    if (updateError) {
      console.error('Invoice update error:', updateError);
      // Attempt to rollback payment
      await supabase.from('income').delete().eq('id', payment.id);
      return NextResponse.json(
        { error: 'Failed to update invoice' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        payment,
        invoice: updatedInvoice
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error recording payment:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

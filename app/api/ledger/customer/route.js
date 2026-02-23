import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customer_id');
    const paymentStatus = searchParams.get('payment_status'); // all, paid, pending

    // Build query for ledger entries - get all entries first for balance calculation
    let query = supabase
      .from('ledger_entries')
      .select('*')
      .eq('company_id', session.companyId)
      .eq('entity_type', 'customer');

    // Apply filters if needed
    const filterCustomerId = customerId && customerId !== 'all' ? parseInt(customerId) : null;
    const filterStatus = paymentStatus && paymentStatus !== 'all' ? paymentStatus : null;

    if (filterCustomerId) {
      query = query.eq('entity_id', filterCustomerId);
    }

    if (filterStatus) {
      query = query.eq('payment_status', filterStatus);
    }

    // Get all entries for balance calculation (must be sorted by date ascending for correct running balance)
    const { data: allEntries, error } = await query.order('entry_date', { ascending: true }).order('id', { ascending: true });

    if (error) {
      console.error('Error fetching ledger entries:', error);
      return NextResponse.json(
        { error: 'Failed to fetch ledger entries' },
        { status: 500 }
      );
    }

    // Fetch customer details for all entries
    const customerIds = [...new Set(allEntries.map(e => e.entity_id))];
    const { data: customers } = await supabase
      .from('customers')
      .select('id, name, email, phone, business_name')
      .in('id', customerIds);

    const customerMap = {};
    (customers || []).forEach(c => {
      customerMap[c.id] = c;
    });

    // Calculate running balance grouped by customer (from oldest to newest)
    const customerBalances = {};
    const entriesWithBalance = allEntries.map(entry => {
      const customerId = entry.entity_id;
      if (!customerBalances[customerId]) {
        customerBalances[customerId] = 0;
      }

      // Debit = customer owes us (increases balance owed)
      // Credit = customer paid us (decreases balance owed)
      customerBalances[customerId] += (parseFloat(entry.debit) || 0) - (parseFloat(entry.credit) || 0);

      return {
        ...entry,
        customer: customerMap[customerId] || null,
        balance: customerBalances[customerId] // Positive balance = customer owes us
      };
    });

    // Keep chronological order (oldest first) for proper ledger display
    const entries = entriesWithBalance;

    // Calculate summary stats
    const stats = {
      total_entries: entries.length,
      total_debit: allEntries.reduce((sum, e) => sum + (parseFloat(e.debit) || 0), 0),
      total_credit: allEntries.reduce((sum, e) => sum + (parseFloat(e.credit) || 0), 0),
      pending_count: allEntries.filter(e => e.payment_status === 'pending' || e.payment_status === 'partial').length,
      paid_count: allEntries.filter(e => e.payment_status === 'paid').length,
      overall_balance: allEntries.reduce((sum, e) => sum + (parseFloat(e.debit) || 0) - (parseFloat(e.credit) || 0), 0)
    };

    return NextResponse.json({
      entries: entries,
      stats
    });
  } catch (error) {
    console.error('Error in GET /api/ledger/customer:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

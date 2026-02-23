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
    const expenseTitle = searchParams.get('expense_title');

    // Fetch ledger entries for suppliers/expenses
    let query = supabase
      .from('ledger_entries')
      .select(`
        *,
        suppliers(id, name),
        expenses!ledger_entries_reference_id_fkey(id, title, category_id, expense_categories(name))
      `)
      .eq('company_id', session.companyId)
      .eq('entity_type', 'supplier')
      .order('entry_date', { ascending: false });

    const { data: ledgerEntries, error } = await query;

    if (error) {
      console.error('Error fetching ledger entries:', error);
      return NextResponse.json(
        { error: 'Failed to fetch ledger entries' },
        { status: 500 }
      );
    }

    // Calculate running balance
    let runningBalance = 0;
    const entriesWithBalance = ledgerEntries.map(entry => {
      const debit = parseFloat(entry.debit) || 0;
      const credit = parseFloat(entry.credit) || 0;
      runningBalance += debit - credit;

      return {
        ...entry,
        balance: runningBalance,
        supplier_name: entry.suppliers?.name || 'Unknown',
        expense_title: entry.expenses?.title || '-',
        category_name: entry.expenses?.expense_categories?.name || '-'
      };
    });

    // Filter by expense title if specified
    let filteredEntries = entriesWithBalance;
    if (expenseTitle && expenseTitle !== 'all') {
      filteredEntries = entriesWithBalance.filter(e => e.expense_title === expenseTitle);
    }

    // Calculate summary stats
    const stats = {
      total_debit: filteredEntries.reduce((sum, e) => sum + (parseFloat(e.debit) || 0), 0),
      total_credit: filteredEntries.reduce((sum, e) => sum + (parseFloat(e.credit) || 0), 0),
      total_count: filteredEntries.length,
      by_title: {}
    };

    // Group by expense title for stats
    filteredEntries.forEach(entry => {
      const title = entry.expense_title;
      if (!stats.by_title[title]) {
        stats.by_title[title] = {
          total_debit: 0,
          total_credit: 0,
          count: 0
        };
      }
      stats.by_title[title].total_debit += parseFloat(entry.debit) || 0;
      stats.by_title[title].total_credit += parseFloat(entry.credit) || 0;
      stats.by_title[title].count += 1;
    });

    return NextResponse.json({
      entries: filteredEntries,
      stats
    });
  } catch (error) {
    console.error('Error in GET /api/ledger/supplier:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

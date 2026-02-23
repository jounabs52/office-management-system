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

    // Fetch distinct expense titles
    const { data: expenses, error } = await supabase
      .from('expenses')
      .select('title')
      .eq('company_id', session.companyId)
      .order('title', { ascending: true });

    if (error) {
      console.error('Error fetching expense titles:', error);
      return NextResponse.json(
        { error: 'Failed to fetch expense titles' },
        { status: 500 }
      );
    }

    // Get unique titles
    const uniqueTitles = [...new Set(expenses.map(e => e.title))];

    return NextResponse.json({ titles: uniqueTitles });
  } catch (error) {
    console.error('Error in GET /api/expenses/titles:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

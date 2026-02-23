import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch all expense categories for the logged-in company
export async function GET(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const { data: categories, error } = await supabase
      .from('expense_categories')
      .select('*')
      .eq('company_id', session.companyId)
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) {
      console.error('Database error fetching expense categories:', error);
      return NextResponse.json(
        { error: 'Failed to fetch expense categories' },
        { status: 500 }
      );
    }

    return NextResponse.json({ categories: categories || [] });
  } catch (error) {
    console.error('Error in GET /api/expense-categories:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new expense category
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
    const { name, description } = body;

    // Validation
    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Category name is required' },
        { status: 400 }
      );
    }

    // Check if category already exists
    const { data: existingCategory } = await supabase
      .from('expense_categories')
      .select('id')
      .eq('company_id', session.companyId)
      .eq('name', name.trim())
      .single();

    if (existingCategory) {
      return NextResponse.json(
        { error: 'Category with this name already exists' },
        { status: 400 }
      );
    }

    const categoryData = {
      company_id: session.companyId,
      name: name.trim(),
      description: description?.trim() || null,
      is_active: true
    };

    const { data: category, error: categoryError } = await supabase
      .from('expense_categories')
      .insert([categoryData])
      .select()
      .single();

    if (categoryError) {
      console.error('Database error creating expense category:', categoryError);
      return NextResponse.json(
        { error: 'Failed to create expense category', details: categoryError.message },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { category, message: 'Expense category created successfully' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error in POST /api/expense-categories:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch settings by category
export async function GET(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');

    if (!category) {
      return NextResponse.json(
        { error: 'Category parameter is required' },
        { status: 400 }
      );
    }

    // Fetch all settings for the category
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .eq('company_id', session.companyId)
      .eq('category', category);

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch settings' },
        { status: 500 }
      );
    }

    // Convert array of settings to object with proper type conversion
    const settingsObject = {};
    if (data) {
      data.forEach(setting => {
        let value = setting.value;
        // Convert string 'true'/'false' to boolean
        if (value === 'true') value = true;
        else if (value === 'false') value = false;
        // Convert numeric strings to numbers (but not hex colors)
        else if (!isNaN(value) && value !== '' && !value?.startsWith?.('#')) {
          value = Number(value);
        }
        settingsObject[setting.key] = value;
      });
    }

    return NextResponse.json({
      settings: settingsObject
    });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}

// POST/PUT - Save or update settings
export async function POST(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized - Please log in' },
        { status: 401 }
      );
    }

    const { category, settings } = await request.json();

    if (!category || !settings) {
      return NextResponse.json(
        { error: 'Category and settings are required' },
        { status: 400 }
      );
    }

    // Upsert each setting - convert values to strings for storage
    const promises = Object.entries(settings).map(([key, value]) => {
      // Convert boolean and other types to string for consistent storage
      const stringValue = typeof value === 'boolean' ? String(value) : value;
      return supabase
        .from('settings')
        .upsert({
          company_id: session.companyId,
          category,
          key,
          value: stringValue
        }, {
          onConflict: 'company_id,category,key'
        });
    });

    const results = await Promise.all(promises);

    // Check for errors
    const errors = results.filter(result => result.error);
    if (errors.length > 0) {
      console.error('Database errors:', errors);
      return NextResponse.json(
        { error: 'Failed to save some settings' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message: 'Settings saved successfully'
    });
  } catch (error) {
    console.error('Error saving settings:', error);
    return NextResponse.json(
      { error: 'Failed to save settings' },
      { status: 500 }
    );
  }
}

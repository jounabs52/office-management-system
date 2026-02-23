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

    // Fetch income/invoice settings to get prefix and start number
    const { data: settingsData } = await supabase
      .from('settings')
      .select('key, value')
      .eq('company_id', session.companyId)
      .eq('category', 'income_invoice')
      .in('key', ['invoice_prefix', 'invoice_starting_number', 'auto_generate_invoice_number']);

    const settings = {};
    if (settingsData) {
      settingsData.forEach(setting => {
        settings[setting.key] = setting.value;
      });
    }

    // Check if auto-generate is enabled
    if (!settings.auto_generate_invoice_number) {
      return NextResponse.json({ nextNumber: '', autoGenerate: false });
    }

    // Get the last invoice number to extract the numeric part
    const { data: invoices } = await supabase
      .from('invoices')
      .select('invoice_number')
      .eq('company_id', session.companyId)
      .order('id', { ascending: false })
      .limit(100); // Get last 100 to find highest number

    let maxNumber = 0;
    const prefix = settings.invoice_prefix || 'INV-';

    if (invoices && invoices.length > 0) {
      // Extract numbers from existing invoice numbers
      invoices.forEach(inv => {
        if (inv.invoice_number) {
          // Remove prefix and extract numeric part
          const numericPart = inv.invoice_number.replace(prefix, '');
          const num = parseInt(numericPart);
          if (!isNaN(num) && num > maxNumber) {
            maxNumber = num;
          }
        }
      });
    }

    // Generate next number
    const startNumber = parseInt(settings.invoice_starting_number) || 1001;
    const nextNumericValue = Math.max(maxNumber + 1, startNumber);
    const nextNumber = `${prefix}${nextNumericValue}`;

    return NextResponse.json({
      nextNumber,
      autoGenerate: true,
      lastNumber: maxNumber
    });

  } catch (error) {
    console.error('Failed to generate next invoice number:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

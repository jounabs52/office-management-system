import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// Generate unique sale ID
const generateSaleId = async (companyId) => {
  const year = new Date().getFullYear();
  const prefix = `SO-${year}-`;

  // Get the last sale for this company this year
  const { data: lastSale } = await supabase
    .from('sales')
    .select('sale_id')
    .eq('company_id', companyId)
    .ilike('sale_id', `${prefix}%`)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  let nextNumber = 1;
  if (lastSale && lastSale.sale_id) {
    const lastNumber = parseInt(lastSale.sale_id.split('-').pop()) || 0;
    nextNumber = lastNumber + 1;
  }

  return `${prefix}${nextNumber.toString().padStart(4, '0')}`;
};

// GET - Fetch all sales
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
    const paymentStatus = searchParams.get('payment_status');
    const subscriptionType = searchParams.get('subscription_type');

    // Fetch sales with items - handle both unified and separate table structures
    let query = supabase
      .from('sales')
      .select(`
        *,
        customer:customers(id, name, email, phone, business_name),
        sale_items!left(id, product_id, product_name, quantity, unit_price, total_price)
      `)
      .eq('company_id', session.companyId)
      .order('created_at', { ascending: false})
      .limit(1000);

    if (customerId) {
      query = query.eq('customer_id', customerId);
    }

    if (paymentStatus) {
      query = query.eq('payment_status', paymentStatus);
    }

    if (subscriptionType) {
      query = query.eq('subscription_type', subscriptionType);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Database error fetching sales:', error);
      return NextResponse.json(
        { error: 'Failed to fetch sales' },
        { status: 500 }
      );
    }

    // Try to fetch hardware items from separate table if it exists
    if (data && data.length > 0) {
      try {
        const saleIds = data.map(sale => sale.id);
        const { data: hardwareItems } = await supabase
          .from('sale_hardware_items')
          .select('*')
          .in('sale_id', saleIds);

        // Merge hardware items into sale_items for each sale
        if (hardwareItems && hardwareItems.length > 0) {
          data.forEach(sale => {
            const saleHardware = hardwareItems.filter(item => item.sale_id === sale.id);
            if (saleHardware.length > 0 && sale.sale_items) {
              sale.sale_items = [...sale.sale_items, ...saleHardware];
            } else if (saleHardware.length > 0) {
              sale.sale_items = saleHardware;
            }
          });
        }
      } catch (e) {
        // sale_hardware_items table doesn't exist, that's fine
        console.log('No separate sale_hardware_items table found');
      }
    }

    // Calculate dynamic payment status based on actual payments received
    if (data && data.length > 0) {
      try {
        // Get all customers from the sales
        const customerIds = [...new Set(data.map(sale => sale.customer_id))];

        // Fetch all payments for these customers
        const { data: allPayments } = await supabase
          .from('payments')
          .select('customer_id, amount, payment_date')
          .in('customer_id', customerIds)
          .eq('company_id', session.companyId)
          .order('payment_date', { ascending: true });

        // Group sales by customer and calculate payment status using FIFO
        const customerSalesMap = {};
        data.forEach(sale => {
          if (!customerSalesMap[sale.customer_id]) {
            customerSalesMap[sale.customer_id] = [];
          }
          customerSalesMap[sale.customer_id].push(sale);
        });

        // For each customer, allocate payments to sales using FIFO
        Object.keys(customerSalesMap).forEach(customerId => {
          const customerSales = customerSalesMap[customerId].sort((a, b) =>
            new Date(a.created_at) - new Date(b.created_at)
          );

          const customerPayments = (allPayments || []).filter(p =>
            p.customer_id === parseInt(customerId)
          );

          const totalPaid = customerPayments.reduce((sum, p) =>
            sum + (parseFloat(p.amount) || 0), 0
          );

          // Allocate payments to sales (FIFO - oldest first)
          let remainingPayment = totalPaid;
          customerSales.forEach(sale => {
            const saleAmount = parseFloat(sale.total_amount) || 0;
            let calculatedStatus = 'pending';

            if (remainingPayment > 0) {
              if (remainingPayment >= saleAmount) {
                // Fully paid
                remainingPayment -= saleAmount;
                calculatedStatus = 'paid';
              } else {
                // Partially paid
                calculatedStatus = 'partial';
                remainingPayment = 0;
              }
            }

            // Update the sale's payment_status with calculated status
            sale.payment_status = calculatedStatus;
          });
        });
      } catch (e) {
        console.log('Error calculating dynamic payment status:', e);
        // If calculation fails, keep original status from database
      }
    }

    return NextResponse.json({ sales: data || [] }, {
      status: 200,
      headers: {
        'Cache-Control': 'private, max-age=30, stale-while-revalidate=60',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in GET /api/sales:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST - Create a new sale
export async function POST(request) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      customer_id,
      subscription_type,
      items,
      hardware_items,
      discount,
      notes
    } = body;

    // Validate required fields
    if (!customer_id) {
      return NextResponse.json(
        { error: 'Customer is required' },
        { status: 400 }
      );
    }

    if ((!items || items.length === 0) && (!hardware_items || hardware_items.length === 0)) {
      return NextResponse.json(
        { error: 'At least one product or hardware item is required' },
        { status: 400 }
      );
    }

    if (!subscription_type) {
      return NextResponse.json(
        { error: 'Subscription type is required' },
        { status: 400 }
      );
    }

    // Calculate totals from both products and hardware
    const productSubtotal = (items || []).reduce((sum, item) => sum + (parseFloat(item.total_price) || 0), 0);
    const hardwareSubtotal = (hardware_items || []).reduce((sum, item) => sum + (parseFloat(item.total_price) || 0), 0);
    const subtotal = productSubtotal + hardwareSubtotal;
    const discountAmount = parseFloat(discount) || 0;
    const totalAmount = subtotal - discountAmount;

    // Generate unique sale ID
    const saleId = await generateSaleId(session.companyId);

    // Create sale
    const { data: sale, error: saleError } = await supabase
      .from('sales')
      .insert([{
        company_id: session.companyId,
        sale_id: saleId,
        customer_id: parseInt(customer_id),
        subscription_type,
        subtotal,
        discount: discountAmount,
        total_amount: totalAmount,
        payment_status: 'pending',
        notes: notes?.trim() || null
      }])
      .select('*')
      .single();

    if (saleError) {
      console.error('Database error creating sale:', saleError);
      return NextResponse.json(
        { error: 'Failed to create sale' },
        { status: 500 }
      );
    }

    // Create sale items (products)
    if (items && items.length > 0) {
      const saleItems = items.map(item => ({
        sale_id: sale.id,
        product_id: parseInt(item.product_id),
        product_name: item.product_name,
        quantity: parseInt(item.quantity) || 1,
        unit_price: parseFloat(item.unit_price) || 0,
        total_price: parseFloat(item.total_price) || 0
      }));

      const { error: itemsError } = await supabase
        .from('sale_items')
        .insert(saleItems);

      if (itemsError) {
        console.error('Database error creating sale items:', itemsError);
        // Delete the sale if items fail
        await supabase.from('sales').delete().eq('id', sale.id);
        return NextResponse.json(
          { error: 'Failed to create sale items' },
          { status: 500 }
        );
      }
    }

    // Create hardware items - try unified sale_items table first, fallback to separate table
    if (hardware_items && hardware_items.length > 0) {
      const hardwareItems = hardware_items.map(item => ({
        sale_id: sale.id,
        hardware_id: parseInt(item.hardware_id),
        hardware_name: item.hardware_name,
        quantity: parseInt(item.quantity) || 1,
        unit_price: parseFloat(item.unit_price) || 0,
        total_price: parseFloat(item.total_price) || 0
      }));

      // Try to insert into sale_items first (unified approach)
      let { error: hardwareError } = await supabase
        .from('sale_items')
        .insert(hardwareItems);

      // If that fails, try sale_hardware_items table (separate table approach)
      if (hardwareError) {
        console.log('Trying separate sale_hardware_items table...');
        const { error: separateError } = await supabase
          .from('sale_hardware_items')
          .insert(hardwareItems);

        if (separateError) {
          console.error('Database error creating hardware items:', separateError);
          console.log('Note: Run add_hardware_columns_to_sale_items.sql to enable hardware support in sale_items table');
          // Delete the sale if hardware items fail
          await supabase.from('sales').delete().eq('id', sale.id);
          return NextResponse.json(
            { error: 'Failed to create hardware items. Please add hardware columns to sale_items table or create sale_hardware_items table.' },
            { status: 500 }
          );
        }
      }
    }

    // Update customer's total_spend and transaction_count
    const { data: customerData } = await supabase
      .from('customers')
      .select('total_spend, transaction_count')
      .eq('id', customer_id)
      .single();

    if (customerData) {
      await supabase
        .from('customers')
        .update({
          total_spend: (parseFloat(customerData.total_spend) || 0) + totalAmount,
          transaction_count: (parseInt(customerData.transaction_count) || 0) + 1,
          last_payment_date: new Date().toISOString(),
          first_payment_date: customerData.first_payment_date || new Date().toISOString()
        })
        .eq('id', customer_id);
    }

    // Create ledger entry for the sale (customer owes us - DEBIT)
    try {
      await supabase
        .from('ledger_entries')
        .insert({
          company_id: session.companyId,
          entity_type: 'customer',
          entity_id: parseInt(customer_id),
          entry_date: new Date().toISOString().split('T')[0],
          description: `Sale Order: ${saleId}`,
          reference_type: 'sale',
          reference_id: sale.id,
          debit: totalAmount, // Customer owes us
          credit: 0,
          payment_status: 'pending',
          notes: notes?.trim() || null
        });
    } catch (ledgerError) {
      console.warn('Could not create ledger entry for sale:', ledgerError);
      // Don't fail the sale if ledger creation fails
    }

    return NextResponse.json({ sale }, { status: 201 });
  } catch (error) {
    console.error('Error in POST /api/sales:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

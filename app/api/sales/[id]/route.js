import { NextResponse } from 'next/server';
import supabase from '@/lib/db';
import { getSession } from '@/lib/auth';

// GET - Fetch single sale
export async function GET(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;

    const { data: sale, error } = await supabase
      .from('sales')
      .select(`
        *,
        customer:customers(id, name, email, phone, business_name, address),
        sale_items!left(id, product_id, product_name, quantity, unit_price, total_price)
      `)
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (error) {
      console.error('Error fetching sale:', error);
      return NextResponse.json({ error: 'Sale not found' }, { status: 404 });
    }

    // Try to fetch hardware items from separate table if it exists
    if (sale) {
      try {
        const { data: hardwareItems } = await supabase
          .from('sale_hardware_items')
          .select('*')
          .eq('sale_id', sale.id);

        // Merge hardware items into sale_items
        if (hardwareItems && hardwareItems.length > 0) {
          if (sale.sale_items) {
            sale.sale_items = [...sale.sale_items, ...hardwareItems];
          } else {
            sale.sale_items = hardwareItems;
          }
        }
      } catch (e) {
        // sale_hardware_items table doesn't exist, that's fine
        console.log('No separate sale_hardware_items table found');
      }
    }

    return NextResponse.json({ sale }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in GET /api/sales/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PUT - Update sale
export async function PUT(request, { params }) {
  try {
    const [session, body, paramsData] = await Promise.all([
      getSession(),
      request.json(),
      params
    ]);

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = paramsData;
    const {
      customer_id,
      subscription_type,
      items = [],
      hardware_items = [],
      discount,
      notes,
      payment_status
    } = body;

    // Calculate totals
    const productsSubtotal = items.reduce((sum, item) => {
      return sum + (parseFloat(item.total_price) || 0);
    }, 0);

    const hardwareSubtotal = hardware_items.reduce((sum, item) => {
      return sum + (parseFloat(item.total_price) || 0);
    }, 0);

    const subtotal = productsSubtotal + hardwareSubtotal;
    const discountAmount = parseFloat(discount) || 0;
    const totalAmount = subtotal - discountAmount;

    // Update main sale record
    const updateData = {
      customer_id,
      subscription_type,
      subtotal,
      discount: discountAmount,
      total_amount: totalAmount,
      notes: notes?.trim() || null,
      updated_at: new Date().toISOString()
    };

    if (payment_status) {
      updateData.payment_status = payment_status;
    }

    const { error: saleError } = await supabase
      .from('sales')
      .update(updateData)
      .eq('id', id)
      .eq('company_id', session.companyId);

    if (saleError) {
      console.error('Error updating sale:', saleError);
      return NextResponse.json({ error: 'Failed to update sale' }, { status: 500 });
    }

    // Delete existing sale items
    await supabase
      .from('sale_items')
      .delete()
      .eq('sale_id', id);

    // Insert new product items
    if (items.length > 0) {
      const productItems = items.map(item => ({
        sale_id: parseInt(id),
        product_id: parseInt(item.product_id),
        product_name: item.product_name,
        quantity: parseInt(item.quantity),
        unit_price: parseFloat(item.unit_price),
        total_price: parseFloat(item.total_price)
      }));

      const { error: itemsError } = await supabase
        .from('sale_items')
        .insert(productItems);

      if (itemsError) {
        console.error('Error inserting product items:', itemsError);
        return NextResponse.json({ error: 'Failed to update sale items' }, { status: 500 });
      }
    }

    // Insert new hardware items (only if hardware columns exist in sale_items)
    if (hardware_items.length > 0) {
      // Try to insert hardware items - will fail gracefully if columns don't exist
      try {
        const hardwareItemsData = hardware_items.map(item => ({
          sale_id: parseInt(id),
          hardware_id: parseInt(item.hardware_id),
          hardware_name: item.hardware_name,
          quantity: parseInt(item.quantity),
          unit_price: parseFloat(item.unit_price),
          total_price: parseFloat(item.total_price)
        }));

        const { error: hardwareError } = await supabase
          .from('sale_items')
          .insert(hardwareItemsData);

        if (hardwareError) {
          console.error('Error inserting hardware items:', hardwareError);
          // Don't fail the entire request if hardware insert fails
          console.log('Note: Run add_hardware_columns_to_sale_items.sql to enable hardware support');
        }
      } catch (e) {
        console.error('Hardware insert failed:', e);
      }
    }

    // Fetch updated sale with all relations
    const { data: sale, error: fetchError } = await supabase
      .from('sales')
      .select(`
        *,
        customer:customers(id, name, email, phone, business_name),
        sale_items!left(id, product_id, product_name, quantity, unit_price, total_price)
      `)
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (fetchError) {
      console.error('Error fetching updated sale:', fetchError);
      return NextResponse.json({ error: 'Failed to fetch updated sale' }, { status: 500 });
    }

    // Try to fetch hardware items from separate table if it exists
    if (sale) {
      try {
        const { data: hardwareItems } = await supabase
          .from('sale_hardware_items')
          .select('*')
          .eq('sale_id', sale.id);

        // Merge hardware items into sale_items
        if (hardwareItems && hardwareItems.length > 0) {
          if (sale.sale_items) {
            sale.sale_items = [...sale.sale_items, ...hardwareItems];
          } else {
            sale.sale_items = hardwareItems;
          }
        }
      } catch (e) {
        // sale_hardware_items table doesn't exist, that's fine
        console.log('No separate sale_hardware_items table found');
      }
    }

    return NextResponse.json({ sale }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in PUT /api/sales/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE - Delete sale
export async function DELETE(request, { params }) {
  try {
    const session = await getSession();

    if (!session || !session.companyId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Get sale details first to update customer stats
    const { data: sale } = await supabase
      .from('sales')
      .select('customer_id, total_amount')
      .eq('id', id)
      .eq('company_id', session.companyId)
      .single();

    if (sale) {
      // Update customer's stats
      const { data: customerData } = await supabase
        .from('customers')
        .select('total_spend, transaction_count')
        .eq('id', sale.customer_id)
        .single();

      if (customerData) {
        await supabase
          .from('customers')
          .update({
            total_spend: Math.max(0, (parseFloat(customerData.total_spend) || 0) - (parseFloat(sale.total_amount) || 0)),
            transaction_count: Math.max(0, (parseInt(customerData.transaction_count) || 0) - 1)
          })
          .eq('id', sale.customer_id);
      }
    }

    // Delete sale (sale_items will be cascade deleted)
    const { error } = await supabase
      .from('sales')
      .delete()
      .eq('id', id)
      .eq('company_id', session.companyId);

    if (error) {
      console.error('Error deleting sale:', error);
      return NextResponse.json({ error: 'Failed to delete sale' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Sale deleted successfully' }, {
      status: 200,
      headers: {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error in DELETE /api/sales/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

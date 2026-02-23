-- =====================================================
-- MISSING DATABASE FUNCTIONS FOR OFFICE MANAGEMENT SYSTEM
-- This file contains all the database functions that are
-- referenced in the schema but were not defined
-- =====================================================

-- =====================================================
-- 1. UPDATE TIMESTAMP FUNCTION
-- Used by multiple triggers to update 'updated_at' column
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 2. GENERATE SALES INVOICE NUMBER
-- Generates unique invoice numbers in format: INV-YYYY-NNNN
-- =====================================================
CREATE OR REPLACE FUNCTION generate_sales_invoice_number(p_company_id INTEGER)
RETURNS VARCHAR AS $$
DECLARE
    v_year VARCHAR(4);
    v_next_number INTEGER;
    v_invoice_number VARCHAR(100);
BEGIN
    -- Get current year
    v_year := TO_CHAR(CURRENT_DATE, 'YYYY');

    -- Get the count of invoices for this company in current year
    SELECT COUNT(*) + 1
    INTO v_next_number
    FROM sales_invoices
    WHERE company_id = p_company_id
    AND EXTRACT(YEAR FROM issue_date) = EXTRACT(YEAR FROM CURRENT_DATE);

    -- Format: INV-YYYY-0001, INV-YYYY-0002, etc.
    v_invoice_number := 'INV-' || v_year || '-' || LPAD(v_next_number::TEXT, 4, '0');

    RETURN v_invoice_number;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 3. CREATE LEDGER ENTRY ON PAYMENT (PAYMENT IN)
-- Automatically creates a ledger entry when payment is received
-- =====================================================
CREATE OR REPLACE FUNCTION create_ledger_entry_on_payment()
RETURNS TRIGGER AS $$
BEGIN
    -- Create a ledger entry for customer payment (CREDIT - payment received)
    INSERT INTO ledger_entries (
        company_id,
        entity_type,
        entity_id,
        entry_date,
        description,
        reference_type,
        reference_id,
        debit,
        credit,
        payment_status,
        payment_method,
        notes
    ) VALUES (
        NEW.company_id,
        'customer',
        NEW.customer_id,
        NEW.payment_date,
        'PR from customer',
        'payment',
        NEW.id,
        0, -- No debit
        NEW.amount, -- Credit (money received)
        'paid',
        NEW.payment_method,
        NEW.description
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 4. CREATE CUSTOMER LEDGER ON PAYMENT
-- Updates customer ledger when payment is received
-- =====================================================
CREATE OR REPLACE FUNCTION create_customer_ledger_on_payment()
RETURNS TRIGGER AS $$
BEGIN
    -- Update customer statistics
    UPDATE customers
    SET
        total_spend = COALESCE(total_spend, 0),
        transaction_count = COALESCE(transaction_count, 0) + 1,
        last_payment_date = NEW.payment_date,
        first_payment_date = COALESCE(first_payment_date, NEW.payment_date)
    WHERE id = NEW.customer_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 5. CREATE LEDGER ENTRY ON SALE (SALES INVOICE)
-- Automatically creates a ledger entry when a sale is made
-- =====================================================
CREATE OR REPLACE FUNCTION create_ledger_entry_on_sale()
RETURNS TRIGGER AS $$
BEGIN
    -- Create a ledger entry for sale (DEBIT - customer owes money)
    INSERT INTO ledger_entries (
        company_id,
        entity_type,
        entity_id,
        entry_date,
        description,
        reference_type,
        reference_id,
        debit,
        credit,
        payment_status,
        payment_method,
        notes
    ) VALUES (
        NEW.company_id,
        'customer',
        NEW.customer_id,
        NEW.issue_date,
        'SO - ' || NEW.invoice_number,
        'sales_invoice',
        NEW.id,
        NEW.total_amount, -- Debit (customer owes)
        0, -- No credit
        NEW.payment_status,
        NULL,
        NEW.notes
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 6. CREATE CUSTOMER LEDGER ON SALE
-- Updates customer information when a sale is made
-- =====================================================
CREATE OR REPLACE FUNCTION create_customer_ledger_on_sale()
RETURNS TRIGGER AS $$
BEGIN
    -- Update customer statistics for sales
    UPDATE customers
    SET
        total_spend = COALESCE(total_spend, 0) + NEW.total_amount,
        transaction_count = COALESCE(transaction_count, 0) + 1,
        payment_status = CASE
            WHEN NEW.payment_status = 'unpaid' THEN 'payment_due'
            WHEN NEW.payment_status = 'partial' THEN 'payment_due'
            ELSE payment_status
        END
    WHERE id = NEW.customer_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 7. CREATE SUPPLIER LEDGER ON EXPENSE
-- Automatically creates a ledger entry when an expense is recorded
-- =====================================================
CREATE OR REPLACE FUNCTION create_supplier_ledger_on_expense()
RETURNS TRIGGER AS $$
DECLARE
    v_supplier_id INTEGER;
    v_vendor_name VARCHAR(255);
BEGIN
    -- Extract vendor name from description or remarks
    v_vendor_name := COALESCE(NEW.remarks, NEW.description, 'Unknown Vendor');

    -- Try to find or create supplier based on vendor name
    -- First, check if a supplier exists with this name
    SELECT id INTO v_supplier_id
    FROM suppliers
    WHERE company_id = NEW.company_id
    AND LOWER(name) = LOWER(SUBSTRING(v_vendor_name FROM 1 FOR 255))
    LIMIT 1;

    -- If no supplier found, create one
    IF v_supplier_id IS NULL THEN
        INSERT INTO suppliers (
            company_id,
            name,
            supplier_type,
            total_purchases,
            transaction_count
        ) VALUES (
            NEW.company_id,
            SUBSTRING(v_vendor_name FROM 1 FOR 255),
            'regular',
            0,
            0
        )
        RETURNING id INTO v_supplier_id;
    END IF;

    -- Create a ledger entry for supplier (DEBIT - we owe money)
    INSERT INTO ledger_entries (
        company_id,
        entity_type,
        entity_id,
        entry_date,
        description,
        reference_type,
        reference_id,
        debit,
        credit,
        payment_status,
        payment_method,
        notes
    ) VALUES (
        NEW.company_id,
        'supplier',
        v_supplier_id,
        NEW.expense_date,
        'Expense: ' || NEW.title,
        'expense',
        NEW.id,
        NEW.amount, -- Debit (we owe)
        0, -- No credit
        NEW.payment_status,
        NEW.payment_method,
        NEW.description
    );

    -- Update supplier statistics
    UPDATE suppliers
    SET
        total_purchases = COALESCE(total_purchases, 0) + NEW.amount,
        transaction_count = COALESCE(transaction_count, 0) + 1,
        last_transaction_date = NEW.expense_date,
        first_transaction_date = COALESCE(first_transaction_date, NEW.expense_date)
    WHERE id = v_supplier_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- INDEXES FOR BETTER PERFORMANCE
-- =====================================================

-- Ensure ledger_entries table has proper indexes
CREATE INDEX IF NOT EXISTS idx_ledger_entries_company_entity
ON ledger_entries(company_id, entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_reference
ON ledger_entries(reference_type, reference_id);

-- =====================================================
-- VERIFICATION QUERIES
-- You can run these to verify the functions were created
-- =====================================================

-- Check if all functions exist:
-- SELECT routine_name
-- FROM information_schema.routines
-- WHERE routine_schema = 'public'
-- AND routine_type = 'FUNCTION'
-- AND routine_name IN (
--     'update_updated_at_column',
--     'generate_sales_invoice_number',
--     'create_ledger_entry_on_payment',
--     'create_customer_ledger_on_payment',
--     'create_ledger_entry_on_sale',
--     'create_customer_ledger_on_sale',
--     'create_supplier_ledger_on_expense'
-- );

-- =====================================================
-- VERIFICATION AND DIAGNOSTIC SCRIPT
-- Run this script to check if all required functions exist
-- =====================================================

-- =====================================================
-- 1. CHECK FOR MISSING FUNCTIONS
-- =====================================================
SELECT
    'CHECKING FOR MISSING FUNCTIONS...' AS status;

SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines
            WHERE routine_schema = 'public'
            AND routine_name = 'update_updated_at_column'
        ) THEN '✓ update_updated_at_column EXISTS'
        ELSE '✗ update_updated_at_column MISSING'
    END AS function_check
UNION ALL
SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines
            WHERE routine_schema = 'public'
            AND routine_name = 'generate_sales_invoice_number'
        ) THEN '✓ generate_sales_invoice_number EXISTS'
        ELSE '✗ generate_sales_invoice_number MISSING'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines
            WHERE routine_schema = 'public'
            AND routine_name = 'create_ledger_entry_on_payment'
        ) THEN '✓ create_ledger_entry_on_payment EXISTS'
        ELSE '✗ create_ledger_entry_on_payment MISSING'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines
            WHERE routine_schema = 'public'
            AND routine_name = 'create_customer_ledger_on_payment'
        ) THEN '✓ create_customer_ledger_on_payment EXISTS'
        ELSE '✗ create_customer_ledger_on_payment MISSING'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines
            WHERE routine_schema = 'public'
            AND routine_name = 'create_ledger_entry_on_sale'
        ) THEN '✓ create_ledger_entry_on_sale EXISTS'
        ELSE '✗ create_ledger_entry_on_sale MISSING'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines
            WHERE routine_schema = 'public'
            AND routine_name = 'create_customer_ledger_on_sale'
        ) THEN '✓ create_customer_ledger_on_sale EXISTS'
        ELSE '✗ create_customer_ledger_on_sale MISSING'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines
            WHERE routine_schema = 'public'
            AND routine_name = 'create_supplier_ledger_on_expense'
        ) THEN '✓ create_supplier_ledger_on_expense EXISTS'
        ELSE '✗ create_supplier_ledger_on_expense MISSING'
    END;

-- =====================================================
-- 2. CHECK FOR MISSING TRIGGERS
-- =====================================================
SELECT
    '' AS separator,
    'CHECKING FOR MISSING TRIGGERS...' AS status;

SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.triggers
            WHERE trigger_name = 'trigger_create_ledger_on_payment'
            AND event_object_table = 'payments'
        ) THEN '✓ trigger_create_ledger_on_payment EXISTS on payments table'
        ELSE '✗ trigger_create_ledger_on_payment MISSING on payments table'
    END AS trigger_check
UNION ALL
SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.triggers
            WHERE trigger_name = 'trigger_customer_ledger_on_payment'
            AND event_object_table = 'payments'
        ) THEN '✓ trigger_customer_ledger_on_payment EXISTS on payments table'
        ELSE '✗ trigger_customer_ledger_on_payment MISSING on payments table'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.triggers
            WHERE trigger_name = 'trigger_create_ledger_on_sale'
            AND event_object_table = 'sales_invoices'
        ) THEN '✓ trigger_create_ledger_on_sale EXISTS on sales_invoices table'
        ELSE '✗ trigger_create_ledger_on_sale MISSING on sales_invoices table'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.triggers
            WHERE trigger_name = 'trigger_customer_ledger_on_sale'
            AND event_object_table = 'sales'
        ) THEN '✓ trigger_customer_ledger_on_sale EXISTS on sales table'
        ELSE '✗ trigger_customer_ledger_on_sale MISSING on sales table'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.triggers
            WHERE trigger_name = 'trigger_supplier_ledger_on_expense'
            AND event_object_table = 'expenses'
        ) THEN '✓ trigger_supplier_ledger_on_expense EXISTS on expenses table'
        ELSE '✗ trigger_supplier_ledger_on_expense MISSING on expenses table'
    END;

-- =====================================================
-- 3. CHECK TABLE STRUCTURE
-- =====================================================
SELECT
    '' AS separator,
    'CHECKING TABLE STRUCTURE...' AS status;

SELECT
    CASE
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'payments')
        THEN '✓ payments table EXISTS'
        ELSE '✗ payments table MISSING'
    END AS table_check
UNION ALL
SELECT
    CASE
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_invoices')
        THEN '✓ sales_invoices table EXISTS'
        ELSE '✗ sales_invoices table MISSING'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'sales_invoice_items')
        THEN '✓ sales_invoice_items table EXISTS'
        ELSE '✗ sales_invoice_items table MISSING'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'ledger_entries')
        THEN '✓ ledger_entries table EXISTS'
        ELSE '✗ ledger_entries table MISSING'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customers')
        THEN '✓ customers table EXISTS'
        ELSE '✗ customers table MISSING'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'suppliers')
        THEN '✓ suppliers table EXISTS'
        ELSE '✗ suppliers table MISSING'
    END
UNION ALL
SELECT
    CASE
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'expenses')
        THEN '✓ expenses table EXISTS'
        ELSE '✗ expenses table MISSING'
    END;

-- =====================================================
-- 4. TEST INVOICE NUMBER GENERATION (if function exists)
-- =====================================================
SELECT
    '' AS separator,
    'TESTING INVOICE NUMBER GENERATION...' AS status;

DO $$
DECLARE
    v_test_invoice_number VARCHAR(100);
    v_company_id INTEGER;
BEGIN
    -- Get first company ID for testing
    SELECT id INTO v_company_id FROM companies LIMIT 1;

    IF v_company_id IS NOT NULL THEN
        -- Try to generate invoice number
        BEGIN
            SELECT generate_sales_invoice_number(v_company_id) INTO v_test_invoice_number;
            RAISE NOTICE 'Test Invoice Number Generated: %', v_test_invoice_number;
        EXCEPTION
            WHEN OTHERS THEN
                RAISE NOTICE 'ERROR: Could not generate invoice number - %', SQLERRM;
        END;
    ELSE
        RAISE NOTICE 'No companies found for testing';
    END IF;
END $$;

-- =====================================================
-- 5. SUMMARY
-- =====================================================
SELECT
    '' AS separator,
    'VERIFICATION COMPLETE!' AS status,
    'If you see any ✗ marks above, you need to run create_missing_functions.sql' AS action;

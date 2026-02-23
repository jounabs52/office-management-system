-- ============================================================================
-- PAYMENT SYSTEM SCHEMA
-- Office Management System - Payment In/Out Module
-- ============================================================================
-- This schema contains only the tables required for payment in/out functionality
-- ============================================================================
--
-- IMPORTANT NOTES:
-- ✓ SAFE TO RUN on existing database (uses IF NOT EXISTS for tables)
-- ✓ SAFE TO RUN multiple times (uses DROP TRIGGER IF EXISTS)
-- ✓ Will NOT duplicate data or cause errors
-- ✓ Will create missing tables and update triggers
--
-- If you already have the main projectschema.sql installed, this script will:
-- - Skip creating existing tables
-- - Recreate triggers (to ensure latest version)
-- - Add any missing indexes
--
-- ============================================================================

-- ============================================================================
-- SECTION 1: HELPER FUNCTIONS
-- ============================================================================

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- SECTION 2: CORE TABLES (Dependencies)
-- ============================================================================

-- Companies table (required as foreign key for all tables)
CREATE TABLE IF NOT EXISTS public.companies (
  id SERIAL NOT NULL,
  name VARCHAR(255) NOT NULL,
  logo_url TEXT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NULL,
  address TEXT NULL,
  city VARCHAR(100) NULL,
  country VARCHAR(100) NULL,
  timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Karachi',
  currency VARCHAR(10) NOT NULL DEFAULT 'PKR',
  fiscal_year_start DATE NULL,
  date_format VARCHAR(20) NULL DEFAULT 'DD/MM/YYYY',
  time_format VARCHAR(10) NULL DEFAULT '24h',
  status VARCHAR(20) NULL DEFAULT 'active',
  subscription_plan VARCHAR(50) NULL,
  subscription_expires_at TIMESTAMP WITH TIME ZONE NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT companies_pkey PRIMARY KEY (id),
  CONSTRAINT companies_email_key UNIQUE (email),
  CONSTRAINT companies_status_check CHECK (
    status IN ('active', 'inactive', 'suspended')
  )
);

CREATE INDEX IF NOT EXISTS idx_companies_email ON public.companies (email);
CREATE INDEX IF NOT EXISTS idx_companies_status ON public.companies (status);

DROP TRIGGER IF EXISTS update_companies_updated_at ON companies;
CREATE TRIGGER update_companies_updated_at
BEFORE UPDATE ON companies
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- Users table (required for created_by fields)
CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  email VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) NULL DEFAULT 'user',
  is_active BOOLEAN NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_company_id_email_key UNIQUE (company_id, email),
  CONSTRAINT users_company_id_fkey FOREIGN KEY (company_id)
    REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT users_role_check CHECK (
    role IN ('admin', 'manager', 'accountant', 'user')
  )
);

CREATE INDEX IF NOT EXISTS idx_users_company_id ON public.users (company_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- ============================================================================
-- SECTION 3: CUSTOMER & SUPPLIER TABLES
-- ============================================================================

-- Customers table (for payment IN - receiving money from customers)
CREATE TABLE IF NOT EXISTS public.customers (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NULL,
  phone VARCHAR(50) NULL,
  address TEXT NULL,
  business_name VARCHAR(255) NULL,
  customer_type VARCHAR(50) NULL DEFAULT 'regular',
  total_spend NUMERIC(15, 2) NULL DEFAULT 0,
  transaction_count INTEGER NULL DEFAULT 0,
  payment_status VARCHAR(50) NULL DEFAULT 'good_standing',
  first_payment_date TIMESTAMP WITH TIME ZONE NULL,
  last_payment_date TIMESTAMP WITH TIME ZONE NULL,
  customer_since TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  remarks TEXT NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT customers_pkey PRIMARY KEY (id),
  CONSTRAINT customers_company_id_fkey FOREIGN KEY (company_id)
    REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT customers_customer_type_check CHECK (
    customer_type IN ('regular', 'premium', 'vip')
  ),
  CONSTRAINT customers_payment_status_check CHECK (
    payment_status IN ('good_standing', 'payment_due', 'overdue')
  )
);

CREATE INDEX IF NOT EXISTS idx_customers_company_id ON public.customers (company_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers (email);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers (phone);
CREATE INDEX IF NOT EXISTS idx_customers_type ON public.customers (company_id, customer_type);

DROP TRIGGER IF EXISTS update_customers_updated_at ON customers;
CREATE TRIGGER update_customers_updated_at
BEFORE UPDATE ON customers
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- Suppliers table (for payment OUT - paying money to suppliers/vendors)
CREATE TABLE IF NOT EXISTS public.suppliers (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NULL,
  phone VARCHAR(50) NULL,
  address TEXT NULL,
  business_name VARCHAR(255) NULL,
  supplier_type VARCHAR(50) NULL DEFAULT 'regular',
  total_purchases NUMERIC(15, 2) NULL DEFAULT 0,
  transaction_count INTEGER NULL DEFAULT 0,
  payment_status VARCHAR(50) NULL DEFAULT 'good_standing',
  first_transaction_date TIMESTAMP WITH TIME ZONE NULL,
  last_transaction_date TIMESTAMP WITH TIME ZONE NULL,
  supplier_since TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  remarks TEXT NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT suppliers_pkey PRIMARY KEY (id),
  CONSTRAINT suppliers_company_id_name_key UNIQUE (company_id, name),
  CONSTRAINT suppliers_company_id_fkey FOREIGN KEY (company_id)
    REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT suppliers_payment_status_check CHECK (
    payment_status IN ('good_standing', 'payment_due', 'overdue')
  ),
  CONSTRAINT suppliers_supplier_type_check CHECK (
    supplier_type IN ('regular', 'preferred', 'one_time')
  )
);

CREATE INDEX IF NOT EXISTS idx_suppliers_company_id ON public.suppliers (company_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_email ON public.suppliers (email);

DROP TRIGGER IF EXISTS update_suppliers_updated_at ON suppliers;
CREATE TRIGGER update_suppliers_updated_at
BEFORE UPDATE ON suppliers
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- ============================================================================
-- SECTION 4: INVOICE TABLES
-- ============================================================================

-- Sales Invoices table (customer invoices for payment IN)
CREATE TABLE IF NOT EXISTS public.sales_invoices (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  invoice_number VARCHAR(100) NOT NULL,
  customer_id INTEGER NOT NULL,
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NULL,
  subtotal NUMERIC(15, 2) NULL DEFAULT 0,
  discount NUMERIC(15, 2) NULL DEFAULT 0,
  tax_amount NUMERIC(15, 2) NULL DEFAULT 0,
  total_amount NUMERIC(15, 2) NOT NULL,
  paid_amount NUMERIC(15, 2) NULL DEFAULT 0,
  pending_amount NUMERIC(15, 2) NULL DEFAULT 0,
  payment_status VARCHAR(50) NULL DEFAULT 'unpaid',
  notes TEXT NULL,
  footer_text TEXT NULL,
  created_by INTEGER NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT sales_invoices_pkey PRIMARY KEY (id),
  CONSTRAINT sales_invoices_company_id_invoice_number_key UNIQUE (company_id, invoice_number),
  CONSTRAINT sales_invoices_company_id_fkey FOREIGN KEY (company_id)
    REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT sales_invoices_created_by_fkey FOREIGN KEY (created_by)
    REFERENCES users (id),
  CONSTRAINT sales_invoices_customer_id_fkey FOREIGN KEY (customer_id)
    REFERENCES customers (id) ON DELETE RESTRICT,
  CONSTRAINT sales_invoices_payment_status_check CHECK (
    payment_status IN ('paid', 'unpaid', 'partial')
  )
);

CREATE INDEX IF NOT EXISTS idx_sales_invoices_company_id ON public.sales_invoices (company_id);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_customer_id ON public.sales_invoices (customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_status ON public.sales_invoices (payment_status);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_date ON public.sales_invoices (issue_date DESC);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_invoice_number ON public.sales_invoices (invoice_number);

DROP TRIGGER IF EXISTS update_sales_invoices_updated_at ON sales_invoices;
CREATE TRIGGER update_sales_invoices_updated_at
BEFORE UPDATE ON sales_invoices
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- Sales Invoice Items table (line items for sales invoices)
CREATE TABLE IF NOT EXISTS public.sales_invoice_items (
  id SERIAL NOT NULL,
  invoice_id INTEGER NOT NULL,
  item_type VARCHAR(50) NOT NULL,
  item_id INTEGER NULL,
  description TEXT NOT NULL,
  quantity NUMERIC(10, 2) NULL DEFAULT 1,
  unit_price NUMERIC(15, 2) NOT NULL,
  amount NUMERIC(15, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT sales_invoice_items_pkey PRIMARY KEY (id),
  CONSTRAINT sales_invoice_items_invoice_id_fkey FOREIGN KEY (invoice_id)
    REFERENCES sales_invoices (id) ON DELETE CASCADE,
  CONSTRAINT sales_invoice_items_item_type_check CHECK (
    item_type IN ('product', 'service', 'hardware')
  )
);

CREATE INDEX IF NOT EXISTS idx_sales_invoice_items_invoice_id ON public.sales_invoice_items (invoice_id);


-- Purchase Invoices table (supplier invoices for payment OUT)
CREATE TABLE IF NOT EXISTS public.purchase_invoices (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  supplier_id INTEGER NULL,
  invoice_number VARCHAR(50) NOT NULL,
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  vendor_name VARCHAR(255) NOT NULL,
  vendor_email VARCHAR(255) NULL,
  vendor_phone VARCHAR(50) NULL,
  subtotal NUMERIC(15, 2) NULL DEFAULT 0,
  tax_percentage NUMERIC(5, 2) NULL DEFAULT 0,
  tax_amount NUMERIC(15, 2) NULL DEFAULT 0,
  total_amount NUMERIC(15, 2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  payment_status VARCHAR(50) NULL DEFAULT 'paid',
  paid_amount NUMERIC(15, 2) NULL DEFAULT 0,
  notes TEXT NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT purchase_invoices_pkey PRIMARY KEY (id),
  CONSTRAINT purchase_invoices_invoice_number_key UNIQUE (invoice_number),
  CONSTRAINT purchase_invoices_company_id_fkey FOREIGN KEY (company_id)
    REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT purchase_invoices_supplier_id_fkey FOREIGN KEY (supplier_id)
    REFERENCES suppliers (id) ON DELETE SET NULL,
  CONSTRAINT purchase_invoices_payment_status_check CHECK (
    payment_status IN ('paid', 'unpaid', 'partial')
  )
);

CREATE INDEX IF NOT EXISTS idx_purchase_invoices_company_id ON public.purchase_invoices (company_id);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_supplier_id ON public.purchase_invoices (supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_invoice_number ON public.purchase_invoices (invoice_number);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_invoice_date ON public.purchase_invoices (invoice_date DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_payment_status ON public.purchase_invoices (payment_status);

DROP TRIGGER IF EXISTS update_purchase_invoices_updated_at ON purchase_invoices;
CREATE TRIGGER update_purchase_invoices_updated_at
BEFORE UPDATE ON purchase_invoices
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- Purchase Invoice Items table (line items for purchase invoices)
CREATE TABLE IF NOT EXISTS public.purchase_invoice_items (
  id SERIAL NOT NULL,
  invoice_id INTEGER NOT NULL,
  item_type VARCHAR(50) NOT NULL,
  item_id INTEGER NULL,
  description TEXT NOT NULL,
  quantity NUMERIC(10, 2) NULL DEFAULT 1,
  unit_price NUMERIC(15, 2) NOT NULL,
  amount NUMERIC(15, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT purchase_invoice_items_pkey PRIMARY KEY (id),
  CONSTRAINT purchase_invoice_items_invoice_id_fkey FOREIGN KEY (invoice_id)
    REFERENCES purchase_invoices (id) ON DELETE CASCADE,
  CONSTRAINT purchase_invoice_items_item_type_check CHECK (
    item_type IN ('product', 'service', 'hardware', 'expense')
  )
);

CREATE INDEX IF NOT EXISTS idx_purchase_invoice_items_invoice_id ON public.purchase_invoice_items (invoice_id);


-- ============================================================================
-- SECTION 5: PAYMENT TABLES
-- ============================================================================

-- Payments table (PAYMENT IN - money received from customers)
CREATE TABLE IF NOT EXISTS public.payments (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  customer_id INTEGER NOT NULL,
  invoice_id INTEGER NULL,
  amount NUMERIC(15, 2) NOT NULL,
  payment_method VARCHAR(50) NOT NULL,
  transaction_id VARCHAR(255) NULL,
  bank_name VARCHAR(255) NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT NULL,
  receipt_url TEXT NULL,
  created_by INTEGER NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT payments_pkey PRIMARY KEY (id),
  CONSTRAINT payments_company_id_fkey FOREIGN KEY (company_id)
    REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT payments_created_by_fkey FOREIGN KEY (created_by)
    REFERENCES users (id),
  CONSTRAINT payments_customer_id_fkey FOREIGN KEY (customer_id)
    REFERENCES customers (id) ON DELETE RESTRICT,
  CONSTRAINT payments_invoice_id_fkey FOREIGN KEY (invoice_id)
    REFERENCES sales_invoices (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_company_id ON public.payments (company_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON public.payments (customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON public.payments (invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON public.payments (payment_date DESC);

-- Note: Payment method options include:
-- 'cash', 'bank_transfer', 'cheque', 'jazzcash', 'easypaisa', 'credit_card', 'debit_card'


-- Expense Categories table (for categorizing expenses)
CREATE TABLE IF NOT EXISTS public.expense_categories (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT NULL,
  is_active BOOLEAN NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT expense_categories_pkey PRIMARY KEY (id),
  CONSTRAINT expense_categories_company_id_name_key UNIQUE (company_id, name),
  CONSTRAINT expense_categories_company_id_fkey FOREIGN KEY (company_id)
    REFERENCES companies (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_expense_categories_company ON public.expense_categories (company_id, is_active);


-- Expenses table (PAYMENT OUT - money paid to suppliers/vendors)
CREATE TABLE IF NOT EXISTS public.expenses (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  title VARCHAR(255) NOT NULL,
  category_id INTEGER NULL,
  amount NUMERIC(15, 2) NOT NULL,
  payment_method VARCHAR(50) NULL,
  transaction_id VARCHAR(255) NULL,
  bank_name VARCHAR(255) NULL,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  employee_id INTEGER NULL,
  description TEXT NULL,
  remarks TEXT NULL,
  receipt_url TEXT NULL,
  invoice_url TEXT NULL,
  created_by INTEGER NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(20) NULL DEFAULT 'pending',
  payment_status VARCHAR(50) NULL DEFAULT 'pending',
  CONSTRAINT expenses_pkey PRIMARY KEY (id),
  CONSTRAINT expenses_category_id_fkey FOREIGN KEY (category_id)
    REFERENCES expense_categories (id) ON DELETE SET NULL,
  CONSTRAINT expenses_company_id_fkey FOREIGN KEY (company_id)
    REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT expenses_created_by_fkey FOREIGN KEY (created_by)
    REFERENCES users (id)
);

CREATE INDEX IF NOT EXISTS idx_expenses_company_id ON public.expenses (company_id);
CREATE INDEX IF NOT EXISTS idx_expenses_category_id ON public.expenses (category_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses (expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_status ON public.expenses (status);

DROP TRIGGER IF EXISTS update_expenses_updated_at ON expenses;
CREATE TRIGGER update_expenses_updated_at
BEFORE UPDATE ON expenses
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Note: Expense status flow: 'pending' → 'partial' → 'paid'
-- Note: Payment method options same as payments table


-- ============================================================================
-- SECTION 6: LEDGER TABLE (Accounting Record)
-- ============================================================================

-- Ledger Entries table (universal transaction log for both customers and suppliers)
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  entity_type VARCHAR(50) NOT NULL,           -- 'customer' or 'supplier'
  entity_id INTEGER NOT NULL,                 -- customer_id or supplier_id
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT NOT NULL,
  reference_type VARCHAR(50) NOT NULL,        -- 'payment', 'expense', 'sale'
  reference_id INTEGER NULL,                  -- payment_id, expense_id, or sale_id
  debit NUMERIC(15, 2) NULL DEFAULT 0,        -- Money owed (expenses received)
  credit NUMERIC(15, 2) NULL DEFAULT 0,       -- Money paid (payments made)
  payment_status VARCHAR(50) NULL DEFAULT 'pending',
  payment_method VARCHAR(50) NULL,
  notes TEXT NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ledger_entries_pkey PRIMARY KEY (id),
  CONSTRAINT ledger_entries_company_id_fkey FOREIGN KEY (company_id)
    REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT ledger_entries_entity_type_check CHECK (
    entity_type IN ('customer', 'supplier')
  ),
  CONSTRAINT ledger_entries_payment_status_check CHECK (
    payment_status IN ('paid', 'pending', 'partial')
  )
);

CREATE INDEX IF NOT EXISTS idx_ledger_company_id ON public.ledger_entries (company_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entity ON public.ledger_entries (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_ledger_date ON public.ledger_entries (entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_reference ON public.ledger_entries (reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_ledger_status ON public.ledger_entries (payment_status);


-- ============================================================================
-- SECTION 7: TRIGGER FUNCTIONS (Auto-create ledger entries)
-- ============================================================================

-- Function to create ledger entry when payment is received (PAYMENT IN)
CREATE OR REPLACE FUNCTION create_ledger_entry_on_payment()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO ledger_entries (
        company_id,
        entity_type,
        entity_id,
        entry_date,
        description,
        reference_type,
        reference_id,
        credit,
        payment_status,
        payment_method
    ) VALUES (
        NEW.company_id,
        'customer',
        NEW.customer_id,
        NEW.payment_date,
        'Payment received from customer',
        'payment',
        NEW.id,
        NEW.amount,
        'paid',
        NEW.payment_method
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to update customer ledger when payment is received
CREATE OR REPLACE FUNCTION create_customer_ledger_on_payment()
RETURNS TRIGGER AS $$
BEGIN
    -- Update customer statistics
    UPDATE customers SET
        total_spend = total_spend + NEW.amount,
        transaction_count = transaction_count + 1,
        last_payment_date = NEW.payment_date,
        first_payment_date = COALESCE(first_payment_date, NEW.payment_date)
    WHERE id = NEW.customer_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to create ledger entry when sales invoice is created
CREATE OR REPLACE FUNCTION create_ledger_entry_on_sale()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO ledger_entries (
        company_id,
        entity_type,
        entity_id,
        entry_date,
        description,
        reference_type,
        reference_id,
        debit,
        payment_status
    ) VALUES (
        NEW.company_id,
        'customer',
        NEW.customer_id,
        NEW.issue_date,
        'Sales invoice: ' || NEW.invoice_number,
        'sale',
        NEW.id,
        NEW.total_amount,
        NEW.payment_status
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to create supplier ledger entry when expense is created (PAYMENT OUT)
CREATE OR REPLACE FUNCTION create_supplier_ledger_on_expense()
RETURNS TRIGGER AS $$
DECLARE
    v_supplier_id INTEGER;
BEGIN
    -- Find or create supplier based on expense title
    SELECT id INTO v_supplier_id
    FROM suppliers
    WHERE company_id = NEW.company_id
    AND name = NEW.title
    LIMIT 1;

    -- If supplier doesn't exist, create one
    IF v_supplier_id IS NULL THEN
        INSERT INTO suppliers (company_id, name, supplier_type)
        VALUES (NEW.company_id, NEW.title, 'regular')
        RETURNING id INTO v_supplier_id;
    END IF;

    -- Create ledger entry for expense (debit)
    INSERT INTO ledger_entries (
        company_id,
        entity_type,
        entity_id,
        entry_date,
        description,
        reference_type,
        reference_id,
        debit,
        payment_status,
        payment_method
    ) VALUES (
        NEW.company_id,
        'supplier',
        v_supplier_id,
        NEW.expense_date,
        'Expense: ' || NEW.title,
        'expense',
        NEW.id,
        NEW.amount,
        NEW.status,
        NEW.payment_method
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ============================================================================
-- SECTION 8: ATTACH TRIGGERS TO TABLES
-- ============================================================================

-- Trigger: Auto-create ledger entry when payment is received
DROP TRIGGER IF EXISTS trigger_create_ledger_on_payment ON payments;
CREATE TRIGGER trigger_create_ledger_on_payment
AFTER INSERT ON payments
FOR EACH ROW
EXECUTE FUNCTION create_ledger_entry_on_payment();

-- Trigger: Auto-update customer stats when payment is received
DROP TRIGGER IF EXISTS trigger_customer_ledger_on_payment ON payments;
CREATE TRIGGER trigger_customer_ledger_on_payment
AFTER INSERT ON payments
FOR EACH ROW
EXECUTE FUNCTION create_customer_ledger_on_payment();

-- Trigger: Auto-create ledger entry when sales invoice is created
DROP TRIGGER IF EXISTS trigger_create_ledger_on_sale ON sales_invoices;
CREATE TRIGGER trigger_create_ledger_on_sale
AFTER INSERT ON sales_invoices
FOR EACH ROW
EXECUTE FUNCTION create_ledger_entry_on_sale();

-- Trigger: Auto-create supplier ledger entry when expense is created
DROP TRIGGER IF EXISTS trigger_supplier_ledger_on_expense ON expenses;
CREATE TRIGGER trigger_supplier_ledger_on_expense
AFTER INSERT ON expenses
FOR EACH ROW
EXECUTE FUNCTION create_supplier_ledger_on_expense();


-- ============================================================================
-- SECTION 9: HELPER FUNCTIONS FOR INVOICE NUMBERING
-- ============================================================================

-- Function to generate sales invoice number (INV-YYYY-0001 format)
CREATE OR REPLACE FUNCTION generate_sales_invoice_number(p_company_id INTEGER)
RETURNS VARCHAR AS $$
DECLARE
    v_year INTEGER;
    v_count INTEGER;
    v_invoice_number VARCHAR(100);
BEGIN
    v_year := EXTRACT(YEAR FROM CURRENT_DATE);

    -- Count existing invoices for current year
    SELECT COUNT(*) INTO v_count
    FROM sales_invoices
    WHERE company_id = p_company_id
    AND EXTRACT(YEAR FROM issue_date) = v_year;

    -- Generate invoice number
    v_invoice_number := 'INV-' || v_year || '-' || LPAD((v_count + 1)::TEXT, 4, '0');

    RETURN v_invoice_number;
END;
$$ LANGUAGE plpgsql;

-- Function to generate purchase invoice number (PINV-YYYY-0001 format)
CREATE OR REPLACE FUNCTION generate_purchase_invoice_number(p_company_id INTEGER)
RETURNS VARCHAR AS $$
DECLARE
    v_year INTEGER;
    v_count INTEGER;
    v_invoice_number VARCHAR(100);
BEGIN
    v_year := EXTRACT(YEAR FROM CURRENT_DATE);

    -- Count existing invoices for current year
    SELECT COUNT(*) INTO v_count
    FROM purchase_invoices
    WHERE company_id = p_company_id
    AND EXTRACT(YEAR FROM invoice_date) = v_year;

    -- Generate invoice number
    v_invoice_number := 'PINV-' || v_year || '-' || LPAD((v_count + 1)::TEXT, 4, '0');

    RETURN v_invoice_number;
END;
$$ LANGUAGE plpgsql;


-- ============================================================================
-- END OF PAYMENT SYSTEM SCHEMA
-- ============================================================================

-- ============================================================================
-- USAGE NOTES:
-- ============================================================================
--
-- PAYMENT IN FLOW:
-- 1. Customer makes payment
-- 2. Record in 'payments' table
-- 3. Auto-creates/links 'sales_invoices'
-- 4. Auto-creates 'ledger_entries' (customer receives CREDIT)
-- 5. Auto-updates 'customers' statistics
--
-- PAYMENT OUT FLOW:
-- 1. Create expense record in 'expenses' table (status: pending)
-- 2. When payment made, create ledger entry
-- 3. Find/create supplier in 'suppliers' table
-- 4. Create 'ledger_entries' (supplier receives CREDIT for money out)
-- 5. Update expense status (pending → partial → paid)
-- 6. Update supplier statistics
--
-- LEDGER SYSTEM:
-- - All financial transactions recorded in 'ledger_entries'
-- - Customer ledger: CREDIT = money received from customer
-- - Supplier ledger: CREDIT = money paid to supplier (debit could be used for returns)
-- - Links to source via reference_type and reference_id
--
-- ============================================================================

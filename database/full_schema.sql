-- ============================================================================
-- OFFICE MANAGEMENT SYSTEM - COMPLETE DATABASE SCHEMA
-- Ready to run in Supabase SQL Editor (single execution)
-- ============================================================================
-- Tables: 38 | Functions: 7 | Triggers: 25 | Indexes: 75+
-- ============================================================================
-- RUN ORDER: Functions → Tables (dependency order) → Indexes → Triggers
-- ============================================================================


-- ============================================================================
-- SECTION 1: HELPER FUNCTIONS
-- ============================================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ============================================================================
-- SECTION 2: CORE TABLES (No dependencies)
-- ============================================================================

-- 1. COMPANIES (root table - all other tables reference this)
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
  subscription_expires_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT companies_pkey PRIMARY KEY (id),
  CONSTRAINT companies_email_key UNIQUE (email),
  CONSTRAINT companies_status_check CHECK (status IN ('active', 'inactive', 'suspended'))
);

CREATE INDEX IF NOT EXISTS idx_companies_email ON public.companies (email);
CREATE INDEX IF NOT EXISTS idx_companies_status ON public.companies (status);


-- 2. USERS (depends on: companies)
CREATE TABLE IF NOT EXISTS public.users (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  email VARCHAR(255) NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) NULL DEFAULT 'user',
  is_active BOOLEAN NULL DEFAULT true,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_company_id_email_key UNIQUE (company_id, email),
  CONSTRAINT users_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT users_role_check CHECK (role IN ('admin', 'manager', 'accountant', 'user'))
);

CREATE INDEX IF NOT EXISTS idx_users_company_id ON public.users (company_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);


-- ============================================================================
-- SECTION 3: HR TABLES
-- ============================================================================

-- 3. DEPARTMENTS (depends on: companies)
CREATE TABLE IF NOT EXISTS public.departments (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) NULL,
  head_id INTEGER NULL,
  description TEXT NULL,
  status VARCHAR(20) NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT departments_pkey PRIMARY KEY (id),
  CONSTRAINT departments_company_id_name_key UNIQUE (company_id, name),
  CONSTRAINT departments_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT departments_status_check CHECK (status IN ('active', 'inactive'))
);

CREATE INDEX IF NOT EXISTS idx_departments_company_id ON public.departments (company_id);


-- 4. DESIGNATIONS (depends on: companies, departments)
CREATE TABLE IF NOT EXISTS public.designations (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  department_id INTEGER NULL,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) NULL,
  level VARCHAR(50) NULL,
  description TEXT NULL,
  status VARCHAR(20) NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT designations_pkey PRIMARY KEY (id),
  CONSTRAINT designations_company_id_name_key UNIQUE (company_id, name),
  CONSTRAINT designations_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT designations_department_id_fkey FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL,
  CONSTRAINT designations_status_check CHECK (status IN ('active', 'inactive'))
);

CREATE INDEX IF NOT EXISTS idx_designations_company_id ON public.designations (company_id);
CREATE INDEX IF NOT EXISTS idx_designations_department_id ON public.designations (department_id);


-- 5. EMPLOYEES (depends on: companies, users, departments, designations)
CREATE TABLE IF NOT EXISTS public.employees (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  user_id INTEGER NULL,
  employee_id VARCHAR(50) NOT NULL,
  title VARCHAR(10) NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  gender VARCHAR(10) NULL,
  date_of_birth DATE NULL,
  phone VARCHAR(50) NULL,
  email VARCHAR(255) NULL,
  address TEXT NULL,
  city VARCHAR(100) NULL,
  country VARCHAR(100) NULL,
  department_id INTEGER NULL,
  designation_id INTEGER NULL,
  date_of_joining DATE NULL,
  base_salary NUMERIC(15, 2) NULL DEFAULT 0,
  allowances JSONB NULL DEFAULT '{}',
  deductions JSONB NULL DEFAULT '{}',
  picture_url TEXT NULL,
  id_type VARCHAR(50) NULL,
  id_number VARCHAR(100) NULL,
  cv_url TEXT NULL,
  status VARCHAR(20) NULL DEFAULT 'active',
  remarks TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT employees_pkey PRIMARY KEY (id),
  CONSTRAINT employees_company_id_employee_id_key UNIQUE (company_id, employee_id),
  CONSTRAINT employees_user_id_key UNIQUE (user_id),
  CONSTRAINT employees_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT employees_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT employees_department_id_fkey FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE SET NULL,
  CONSTRAINT employees_designation_id_fkey FOREIGN KEY (designation_id) REFERENCES designations (id) ON DELETE SET NULL,
  CONSTRAINT employees_status_check CHECK (status IN ('active', 'inactive', 'terminated')),
  CONSTRAINT employees_gender_check CHECK (gender IN ('male', 'female', 'other')),
  CONSTRAINT employees_id_type_check CHECK (id_type IN ('cnic', 'passport', 'driving_license')),
  CONSTRAINT employees_title_check CHECK (title IN ('Mr', 'Mrs', 'Ms', 'Dr'))
);

CREATE INDEX IF NOT EXISTS idx_employees_company_id ON public.employees (company_id);
CREATE INDEX IF NOT EXISTS idx_employees_department_id ON public.employees (department_id);
CREATE INDEX IF NOT EXISTS idx_employees_status ON public.employees (status);


-- 6. ATTENDANCE (depends on: companies, employees)
CREATE TABLE IF NOT EXISTS public.attendance (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  employee_id INTEGER NOT NULL,
  date DATE NOT NULL,
  check_in_time TIMESTAMPTZ NULL,
  break_start_time TIMESTAMPTZ NULL,
  break_end_time TIMESTAMPTZ NULL,
  check_out_time TIMESTAMPTZ NULL,
  arrival_status VARCHAR(20) NULL,
  total_hours NUMERIC(5, 2) NULL,
  extra_hours NUMERIC(5, 2) NULL DEFAULT 0,
  status VARCHAR(20) NULL DEFAULT 'present',
  remarks TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT attendance_pkey PRIMARY KEY (id),
  CONSTRAINT attendance_company_id_employee_id_date_key UNIQUE (company_id, employee_id, date),
  CONSTRAINT attendance_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT attendance_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
  CONSTRAINT attendance_arrival_status_check CHECK (arrival_status IN ('on_time', 'late', 'half_day')),
  CONSTRAINT attendance_status_check CHECK (status IN ('present', 'absent', 'leave', 'half_day'))
);

CREATE INDEX IF NOT EXISTS idx_attendance_company_id ON public.attendance (company_id);
CREATE INDEX IF NOT EXISTS idx_attendance_employee_id ON public.attendance (employee_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON public.attendance (date);


-- ============================================================================
-- SECTION 4: CUSTOMER & SUPPLIER TABLES
-- ============================================================================

-- 7. CUSTOMERS (depends on: companies)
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
  first_payment_date TIMESTAMPTZ NULL,
  last_payment_date TIMESTAMPTZ NULL,
  customer_since TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  remarks TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT customers_pkey PRIMARY KEY (id),
  CONSTRAINT customers_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT customers_customer_type_check CHECK (customer_type IN ('regular', 'premium', 'vip')),
  CONSTRAINT customers_payment_status_check CHECK (payment_status IN ('good_standing', 'payment_due', 'overdue'))
);

CREATE INDEX IF NOT EXISTS idx_customers_company_id ON public.customers (company_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers (email);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers (phone);
CREATE INDEX IF NOT EXISTS idx_customers_type ON public.customers (company_id, customer_type);


-- 8. SUPPLIERS (depends on: companies)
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
  first_transaction_date TIMESTAMPTZ NULL,
  last_transaction_date TIMESTAMPTZ NULL,
  supplier_since TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  remarks TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT suppliers_pkey PRIMARY KEY (id),
  CONSTRAINT suppliers_company_id_name_key UNIQUE (company_id, name),
  CONSTRAINT suppliers_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT suppliers_payment_status_check CHECK (payment_status IN ('good_standing', 'payment_due', 'overdue')),
  CONSTRAINT suppliers_supplier_type_check CHECK (supplier_type IN ('regular', 'preferred', 'one_time'))
);

CREATE INDEX IF NOT EXISTS idx_suppliers_company_id ON public.suppliers (company_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_email ON public.suppliers (email);


-- ============================================================================
-- SECTION 5: PRODUCT & SERVICE TABLES
-- ============================================================================

-- 9. PRODUCTS - Software/License Products (depends on: companies)
CREATE TABLE IF NOT EXISTS public.products (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT NULL,
  category VARCHAR(100) NULL,
  features JSONB NULL DEFAULT '[]',
  monthly_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  yearly_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  lifetime_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT products_pkey PRIMARY KEY (id),
  CONSTRAINT products_company_id_name_key UNIQUE (company_id, name),
  CONSTRAINT products_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_products_company_id ON public.products (company_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products (is_active);


-- 10. HARDWARE - Physical Hardware (depends on: companies)
CREATE TABLE IF NOT EXISTS public.hardware (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  hardware_name VARCHAR(255) NOT NULL,
  purchase_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  sale_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  remark TEXT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT hardware_pkey PRIMARY KEY (id),
  CONSTRAINT hardware_company_name_unique UNIQUE (company_id, hardware_name),
  CONSTRAINT hardware_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT hardware_status_check CHECK (status IN ('active', 'inactive'))
);

CREATE INDEX IF NOT EXISTS idx_hardware_company_id ON public.hardware (company_id);
CREATE INDEX IF NOT EXISTS idx_hardware_status ON public.hardware (status);
CREATE INDEX IF NOT EXISTS idx_hardware_created_at ON public.hardware (created_at DESC);


-- 11. HARDWARE_PRODUCTS - Hardware Inventory (depends on: companies)
CREATE TABLE IF NOT EXISTS public.hardware_products (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NULL,
  description TEXT NULL,
  cost_price NUMERIC(15, 2) NULL DEFAULT 0,
  selling_price NUMERIC(15, 2) NULL DEFAULT 0,
  stock_quantity INTEGER NULL DEFAULT 0,
  is_active BOOLEAN NULL DEFAULT true,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT hardware_products_pkey PRIMARY KEY (id),
  CONSTRAINT hardware_products_company_id_name_key UNIQUE (company_id, name),
  CONSTRAINT hardware_products_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_hardware_products_company_id ON public.hardware_products (company_id);
CREATE INDEX IF NOT EXISTS idx_hardware_products_category ON public.hardware_products (category);


-- 12. SERVICES - Service Offerings (depends on: companies)
CREATE TABLE IF NOT EXISTS public.services (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  service_name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NULL,
  features JSONB NULL DEFAULT '[]',
  monthly_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  semiannually_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  yearly_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  two_years_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  lifetime_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  custom_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  custom_duration VARCHAR(100) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT services_pkey PRIMARY KEY (id),
  CONSTRAINT services_company_name_unique UNIQUE (company_id, service_name),
  CONSTRAINT services_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT services_status_check CHECK (status IN ('active', 'inactive'))
);

CREATE INDEX IF NOT EXISTS idx_services_company_id ON public.services (company_id);
CREATE INDEX IF NOT EXISTS idx_services_status ON public.services (status);
CREATE INDEX IF NOT EXISTS idx_services_category ON public.services (category);
CREATE INDEX IF NOT EXISTS idx_services_created_at ON public.services (created_at DESC);


-- ============================================================================
-- SECTION 6: INVOICE TABLES
-- ============================================================================

-- 13. SALES_INVOICES (depends on: companies, customers, users)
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
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT sales_invoices_pkey PRIMARY KEY (id),
  CONSTRAINT sales_invoices_company_id_invoice_number_key UNIQUE (company_id, invoice_number),
  CONSTRAINT sales_invoices_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT sales_invoices_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id),
  CONSTRAINT sales_invoices_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE RESTRICT,
  CONSTRAINT sales_invoices_payment_status_check CHECK (payment_status IN ('paid', 'unpaid', 'partial'))
);

CREATE INDEX IF NOT EXISTS idx_sales_invoices_company_id ON public.sales_invoices (company_id);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_customer_id ON public.sales_invoices (customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_status ON public.sales_invoices (payment_status);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_date ON public.sales_invoices (issue_date DESC);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_invoice_number ON public.sales_invoices (invoice_number);
CREATE INDEX IF NOT EXISTS idx_sales_invoices_payment_status ON public.sales_invoices (payment_status);


-- 14. SALES_INVOICE_ITEMS (depends on: sales_invoices)
CREATE TABLE IF NOT EXISTS public.sales_invoice_items (
  id SERIAL NOT NULL,
  invoice_id INTEGER NOT NULL,
  item_type VARCHAR(50) NOT NULL,
  item_id INTEGER NULL,
  description TEXT NOT NULL,
  quantity NUMERIC(10, 2) NULL DEFAULT 1,
  unit_price NUMERIC(15, 2) NOT NULL,
  amount NUMERIC(15, 2) NOT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT sales_invoice_items_pkey PRIMARY KEY (id),
  CONSTRAINT sales_invoice_items_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES sales_invoices (id) ON DELETE CASCADE,
  CONSTRAINT sales_invoice_items_item_type_check CHECK (item_type IN ('product', 'service', 'hardware'))
);

CREATE INDEX IF NOT EXISTS idx_sales_invoice_items_invoice_id ON public.sales_invoice_items (invoice_id);


-- 15. SALES_INVOICE_HARDWARE (depends on: companies, sales_invoices, hardware_products)
CREATE TABLE IF NOT EXISTS public.sales_invoice_hardware (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  invoice_id INTEGER NOT NULL,
  hardware_product_id INTEGER NULL,
  hardware_name VARCHAR(255) NOT NULL,
  quantity INTEGER NULL DEFAULT 1,
  unit_price NUMERIC(15, 2) NOT NULL,
  total_price NUMERIC(15, 2) NOT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT sales_invoice_hardware_pkey PRIMARY KEY (id),
  CONSTRAINT sales_invoice_hardware_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT sales_invoice_hardware_hardware_product_id_fkey FOREIGN KEY (hardware_product_id) REFERENCES hardware_products (id) ON DELETE SET NULL,
  CONSTRAINT sales_invoice_hardware_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES sales_invoices (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sales_invoice_hardware_invoice ON public.sales_invoice_hardware (invoice_id);


-- 16. SALES_INVOICE_SOFTWARE (depends on: companies, sales_invoices, products)
CREATE TABLE IF NOT EXISTS public.sales_invoice_software (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  invoice_id INTEGER NOT NULL,
  product_id INTEGER NULL,
  product_name VARCHAR(255) NOT NULL,
  subscription_type VARCHAR(50) NOT NULL,
  quantity INTEGER NULL DEFAULT 1,
  unit_price NUMERIC(15, 2) NOT NULL,
  total_price NUMERIC(15, 2) NOT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT sales_invoice_software_pkey PRIMARY KEY (id),
  CONSTRAINT sales_invoice_software_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT sales_invoice_software_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES sales_invoices (id) ON DELETE CASCADE,
  CONSTRAINT sales_invoice_software_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE SET NULL,
  CONSTRAINT sales_invoice_software_subscription_type_check CHECK (subscription_type IN ('monthly', 'yearly', 'lifetime'))
);

CREATE INDEX IF NOT EXISTS idx_sales_invoice_software_invoice ON public.sales_invoice_software (invoice_id);


-- 17. PURCHASE_INVOICES (depends on: companies, suppliers)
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
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT purchase_invoices_pkey PRIMARY KEY (id),
  CONSTRAINT purchase_invoices_invoice_number_key UNIQUE (invoice_number),
  CONSTRAINT purchase_invoices_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT purchase_invoices_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers (id) ON DELETE SET NULL,
  CONSTRAINT purchase_invoices_payment_status_check CHECK (payment_status IN ('paid', 'unpaid', 'partial'))
);

CREATE INDEX IF NOT EXISTS idx_purchase_invoices_company_id ON public.purchase_invoices (company_id);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_supplier_id ON public.purchase_invoices (supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_invoice_number ON public.purchase_invoices (invoice_number);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_invoice_date ON public.purchase_invoices (invoice_date DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_invoices_payment_status ON public.purchase_invoices (payment_status);


-- 18. PURCHASE_INVOICE_ITEMS (depends on: purchase_invoices)
CREATE TABLE IF NOT EXISTS public.purchase_invoice_items (
  id SERIAL NOT NULL,
  invoice_id INTEGER NOT NULL,
  item_type VARCHAR(50) NOT NULL,
  item_id INTEGER NULL,
  description TEXT NOT NULL,
  quantity NUMERIC(10, 2) NULL DEFAULT 1,
  unit_price NUMERIC(15, 2) NOT NULL,
  amount NUMERIC(15, 2) NOT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT purchase_invoice_items_pkey PRIMARY KEY (id),
  CONSTRAINT purchase_invoice_items_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES purchase_invoices (id) ON DELETE CASCADE,
  CONSTRAINT purchase_invoice_items_item_type_check CHECK (item_type IN ('product', 'service', 'hardware', 'expense'))
);

CREATE INDEX IF NOT EXISTS idx_purchase_invoice_items_invoice_id ON public.purchase_invoice_items (invoice_id);


-- ============================================================================
-- SECTION 7: SALES TABLES
-- ============================================================================

-- 19. SALES (depends on: companies, customers)
CREATE TABLE IF NOT EXISTS public.sales (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  sale_id VARCHAR(50) NOT NULL,
  customer_id INTEGER NOT NULL,
  subscription_type VARCHAR(20) NOT NULL,
  subtotal NUMERIC(12, 2) NULL DEFAULT 0,
  discount NUMERIC(12, 2) NULL DEFAULT 0,
  total_amount NUMERIC(12, 2) NULL DEFAULT 0,
  payment_status VARCHAR(20) NULL DEFAULT 'pending',
  notes TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT sales_pkey PRIMARY KEY (id),
  CONSTRAINT sales_sale_id_key UNIQUE (sale_id),
  CONSTRAINT sales_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id),
  CONSTRAINT sales_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id),
  CONSTRAINT sales_payment_status_check CHECK (payment_status IN ('pending', 'paid', 'partial', 'cancelled')),
  CONSTRAINT sales_subscription_type_check CHECK (subscription_type IN ('monthly', 'yearly', 'lifetime'))
);

CREATE INDEX IF NOT EXISTS idx_sales_company_id ON public.sales (company_id);
CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON public.sales (customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_payment_status ON public.sales (payment_status);


-- 20. SALE_ITEMS (depends on: sales, products)
CREATE TABLE IF NOT EXISTS public.sale_items (
  id SERIAL NOT NULL,
  sale_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  product_name VARCHAR(255) NOT NULL,
  quantity INTEGER NULL DEFAULT 1,
  unit_price NUMERIC(12, 2) NOT NULL,
  total_price NUMERIC(12, 2) NOT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT sale_items_pkey PRIMARY KEY (id),
  CONSTRAINT sale_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products (id),
  CONSTRAINT sale_items_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON public.sale_items (sale_id);


-- 21. SALE_HARDWARE_ITEMS (depends on: sales, hardware)
CREATE TABLE IF NOT EXISTS public.sale_hardware_items (
  id SERIAL NOT NULL,
  sale_id INTEGER NOT NULL,
  hardware_id INTEGER NOT NULL,
  hardware_name VARCHAR(255) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(15, 2) NOT NULL DEFAULT 0,
  total_price NUMERIC(15, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT sale_hardware_items_pkey PRIMARY KEY (id),
  CONSTRAINT sale_hardware_items_hardware_id_fkey FOREIGN KEY (hardware_id) REFERENCES hardware (id),
  CONSTRAINT sale_hardware_items_sale_id_fkey FOREIGN KEY (sale_id) REFERENCES sales (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sale_hardware_items_sale_id ON public.sale_hardware_items (sale_id);


-- ============================================================================
-- SECTION 8: PAYMENT & EXPENSE TABLES
-- ============================================================================

-- 22. PAYMENTS (depends on: companies, customers, sales_invoices, users)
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
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT payments_pkey PRIMARY KEY (id),
  CONSTRAINT payments_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT payments_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id),
  CONSTRAINT payments_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE RESTRICT,
  CONSTRAINT payments_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES sales_invoices (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_payments_company_id ON public.payments (company_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON public.payments (customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON public.payments (invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON public.payments (payment_date DESC);

-- Payment methods: 'cash', 'bank_transfer', 'cheque', 'jazzcash', 'easypaisa', 'credit_card', 'debit_card'


-- 23. EXPENSE_CATEGORIES (depends on: companies)
CREATE TABLE IF NOT EXISTS public.expense_categories (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT NULL,
  is_active BOOLEAN NULL DEFAULT true,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT expense_categories_pkey PRIMARY KEY (id),
  CONSTRAINT expense_categories_company_id_name_key UNIQUE (company_id, name),
  CONSTRAINT expense_categories_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_expense_categories_company ON public.expense_categories (company_id, is_active);


-- 24. EXPENSES (depends on: companies, expense_categories, users, employees)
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
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  status VARCHAR(20) NULL DEFAULT 'pending',
  payment_status VARCHAR(50) NULL DEFAULT 'pending',
  CONSTRAINT expenses_pkey PRIMARY KEY (id),
  CONSTRAINT expenses_category_id_fkey FOREIGN KEY (category_id) REFERENCES expense_categories (id) ON DELETE SET NULL,
  CONSTRAINT expenses_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT expenses_created_by_fkey FOREIGN KEY (created_by) REFERENCES users (id),
  CONSTRAINT expenses_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_expenses_company_id ON public.expenses (company_id);
CREATE INDEX IF NOT EXISTS idx_expenses_category_id ON public.expenses (category_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses (expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_employee_id ON public.expenses (employee_id);
CREATE INDEX IF NOT EXISTS idx_expenses_status ON public.expenses (status);

-- Expense status flow: 'pending' -> 'partial' -> 'paid'


-- 25. EXPENSE_HARDWARE (depends on: companies, expenses, hardware_products)
CREATE TABLE IF NOT EXISTS public.expense_hardware (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  expense_id INTEGER NOT NULL,
  hardware_product_id INTEGER NULL,
  hardware_name VARCHAR(255) NOT NULL,
  quantity INTEGER NULL DEFAULT 1,
  unit_cost NUMERIC(15, 2) NOT NULL,
  total_cost NUMERIC(15, 2) NOT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT expense_hardware_pkey PRIMARY KEY (id),
  CONSTRAINT expense_hardware_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT expense_hardware_expense_id_fkey FOREIGN KEY (expense_id) REFERENCES expenses (id) ON DELETE CASCADE,
  CONSTRAINT expense_hardware_hardware_product_id_fkey FOREIGN KEY (hardware_product_id) REFERENCES hardware_products (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_expense_hardware_expense ON public.expense_hardware (expense_id);


-- ============================================================================
-- SECTION 9: PAYROLL TABLE
-- ============================================================================

-- 26. PAYROLL (depends on: companies, employees, expenses)
CREATE TABLE IF NOT EXISTS public.payroll (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  employee_id INTEGER NOT NULL,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  base_salary NUMERIC(15, 2) NOT NULL,
  allowances JSONB NULL DEFAULT '{}',
  deductions JSONB NULL DEFAULT '{}',
  overtime_amount NUMERIC(15, 2) NULL DEFAULT 0,
  bonus NUMERIC(15, 2) NULL DEFAULT 0,
  gross_salary NUMERIC(15, 2) NOT NULL,
  total_deductions NUMERIC(15, 2) NULL DEFAULT 0,
  net_salary NUMERIC(15, 2) NOT NULL,
  payment_method VARCHAR(50) NULL,
  transaction_id VARCHAR(255) NULL,
  payment_date DATE NULL,
  status VARCHAR(50) NULL DEFAULT 'pending',
  working_days INTEGER NULL,
  present_days INTEGER NULL,
  absent_days INTEGER NULL,
  late_days INTEGER NULL DEFAULT 0,
  overtime_hours NUMERIC(10, 2) NULL DEFAULT 0,
  total_hours NUMERIC(10, 2) NULL,
  expense_id INTEGER NULL,
  remarks TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT payroll_pkey PRIMARY KEY (id),
  CONSTRAINT payroll_company_id_employee_id_month_year_key UNIQUE (company_id, employee_id, month, year),
  CONSTRAINT payroll_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT payroll_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE,
  CONSTRAINT payroll_expense_id_fkey FOREIGN KEY (expense_id) REFERENCES expenses (id) ON DELETE SET NULL,
  CONSTRAINT payroll_month_check CHECK (month >= 1 AND month <= 12),
  CONSTRAINT payroll_status_check CHECK (status IN ('pending', 'paid', 'cancelled'))
);

CREATE INDEX IF NOT EXISTS idx_payroll_company_id ON public.payroll (company_id);
CREATE INDEX IF NOT EXISTS idx_payroll_employee_id ON public.payroll (employee_id);
CREATE INDEX IF NOT EXISTS idx_payroll_period ON public.payroll (month, year);
CREATE INDEX IF NOT EXISTS idx_payroll_status ON public.payroll (status);
CREATE INDEX IF NOT EXISTS idx_payroll_payment_date ON public.payroll (payment_date);


-- ============================================================================
-- SECTION 10: PROJECTS & INVOICES TABLES
-- ============================================================================

-- 27. PROJECTS (depends on: companies) - used in dashboard & invoices
CREATE TABLE IF NOT EXISTS public.projects (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT NULL,
  category VARCHAR(100) NULL,
  monthly_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  yearly_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  lifetime_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  features JSONB NULL DEFAULT '[]',
  is_active BOOLEAN NOT NULL DEFAULT true,
  status VARCHAR(20) NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT projects_pkey PRIMARY KEY (id),
  CONSTRAINT projects_company_id_name_key UNIQUE (company_id, name),
  CONSTRAINT projects_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_projects_company_id ON public.projects (company_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects (status);
CREATE INDEX IF NOT EXISTS idx_projects_is_active ON public.projects (is_active);
CREATE INDEX IF NOT EXISTS idx_projects_category ON public.projects (category);


-- 28. INVOICES (depends on: companies, projects) - project-based invoicing system
CREATE TABLE IF NOT EXISTS public.invoices (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  invoice_number VARCHAR(100) NOT NULL,
  project_id INTEGER NULL,
  client_name VARCHAR(255) NOT NULL,
  total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
  discount NUMERIC(15, 2) NULL DEFAULT 0,
  tax_amount NUMERIC(15, 2) NULL DEFAULT 0,
  final_amount NUMERIC(15, 2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(15, 2) NULL DEFAULT 0,
  remaining_amount NUMERIC(15, 2) NULL DEFAULT 0,
  status VARCHAR(50) NULL DEFAULT 'pending',
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NULL,
  notes TEXT NULL,
  footer_text TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT invoices_pkey PRIMARY KEY (id),
  CONSTRAINT invoices_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT invoices_project_id_fkey FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
  CONSTRAINT invoices_status_check CHECK (status IN ('pending', 'partial', 'paid', 'cancelled'))
);

CREATE INDEX IF NOT EXISTS idx_invoices_company_id ON public.invoices (company_id);
CREATE INDEX IF NOT EXISTS idx_invoices_project_id ON public.invoices (project_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices (status);
CREATE INDEX IF NOT EXISTS idx_invoices_issue_date ON public.invoices (issue_date DESC);
CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON public.invoices (created_at DESC);


-- 29. INCOME (depends on: companies, invoices) - payment records for project invoices
CREATE TABLE IF NOT EXISTS public.income (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  invoice_id INTEGER NULL,
  client_name VARCHAR(255) NULL,
  income_type VARCHAR(50) NULL DEFAULT 'project_payment',
  amount NUMERIC(15, 2) NOT NULL,
  hardware_amount NUMERIC(15, 2) NULL DEFAULT 0,
  payment_method VARCHAR(50) NOT NULL,
  transaction_id VARCHAR(255) NULL,
  bank_name VARCHAR(255) NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(50) NULL DEFAULT 'paid',
  remarks TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT income_pkey PRIMARY KEY (id),
  CONSTRAINT income_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT income_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_income_company_id ON public.income (company_id);
CREATE INDEX IF NOT EXISTS idx_income_invoice_id ON public.income (invoice_id);
CREATE INDEX IF NOT EXISTS idx_income_payment_date ON public.income (payment_date DESC);
CREATE INDEX IF NOT EXISTS idx_income_income_type ON public.income (income_type);


-- ============================================================================
-- SECTION 11: CUSTOMER SUBSCRIPTION TABLES
-- ============================================================================

-- 30. CUSTOMER_INVOICES (depends on: companies, customers) - subscription invoicing
CREATE TABLE IF NOT EXISTS public.customer_invoices (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  customer_id INTEGER NOT NULL,
  subscription_id INTEGER NULL,
  invoice_number VARCHAR(100) NOT NULL,
  status VARCHAR(50) NULL DEFAULT 'open',
  subtotal NUMERIC(15, 2) NULL DEFAULT 0,
  tax_amount NUMERIC(15, 2) NULL DEFAULT 0,
  discount_amount NUMERIC(15, 2) NULL DEFAULT 0,
  total NUMERIC(15, 2) NOT NULL DEFAULT 0,
  amount_paid NUMERIC(15, 2) NULL DEFAULT 0,
  amount_due NUMERIC(15, 2) NULL DEFAULT 0,
  currency VARCHAR(10) NULL DEFAULT 'PKR',
  period_start DATE NULL,
  period_end DATE NULL,
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NULL,
  frequency VARCHAR(50) NULL,
  notes TEXT NULL,
  metadata JSONB NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT customer_invoices_pkey PRIMARY KEY (id),
  CONSTRAINT customer_invoices_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT customer_invoices_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_customer_invoices_company ON public.customer_invoices (company_id);
CREATE INDEX IF NOT EXISTS idx_customer_invoices_customer ON public.customer_invoices (customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_invoices_issue_date ON public.customer_invoices (issue_date DESC);


-- 31. CUSTOMER_PAYMENTS (depends on: companies, customers) - customer payment records
CREATE TABLE IF NOT EXISTS public.customer_payments (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  customer_id INTEGER NOT NULL,
  subscription_id INTEGER NULL,
  invoice_id INTEGER NULL,
  amount NUMERIC(15, 2) NOT NULL,
  currency VARCHAR(10) NULL DEFAULT 'PKR',
  status VARCHAR(50) NULL DEFAULT 'paid',
  description TEXT NULL,
  payment_type VARCHAR(50) NULL,
  payment_method VARCHAR(50) NULL,
  payment_method_details JSONB NULL,
  transaction_id VARCHAR(255) NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  metadata JSONB NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT customer_payments_pkey PRIMARY KEY (id),
  CONSTRAINT customer_payments_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT customer_payments_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_customer_payments_company ON public.customer_payments (company_id);
CREATE INDEX IF NOT EXISTS idx_customer_payments_customer ON public.customer_payments (customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_payments_date ON public.customer_payments (payment_date DESC);


-- 32. CUSTOMER_PAYMENT_METHODS (depends on: companies, customers)
CREATE TABLE IF NOT EXISTS public.customer_payment_methods (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  customer_id INTEGER NOT NULL,
  type VARCHAR(50) NOT NULL,
  is_active BOOLEAN NULL DEFAULT true,
  is_default BOOLEAN NULL DEFAULT false,
  card_brand VARCHAR(50) NULL,
  card_last_four VARCHAR(4) NULL,
  card_exp_month INTEGER NULL,
  card_exp_year INTEGER NULL,
  bank_name VARCHAR(255) NULL,
  account_last_four VARCHAR(4) NULL,
  wallet_type VARCHAR(50) NULL,
  wallet_number VARCHAR(50) NULL,
  billing_details JSONB NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT customer_payment_methods_pkey PRIMARY KEY (id),
  CONSTRAINT customer_payment_methods_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT customer_payment_methods_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_customer_payment_methods_company ON public.customer_payment_methods (company_id);
CREATE INDEX IF NOT EXISTS idx_customer_payment_methods_customer ON public.customer_payment_methods (customer_id, is_active);


-- ============================================================================
-- SECTION 12: VENDORS & FILE STORAGE TABLES
-- ============================================================================

-- 33. VENDORS (depends on: companies) - vendor/supplier directory
CREATE TABLE IF NOT EXISTS public.vendors (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NULL,
  phone VARCHAR(50) NULL,
  address TEXT NULL,
  business_name VARCHAR(255) NULL,
  remarks TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT vendors_pkey PRIMARY KEY (id),
  CONSTRAINT vendors_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_vendors_company_id ON public.vendors (company_id);
CREATE INDEX IF NOT EXISTS idx_vendors_name ON public.vendors (name);


-- 34. FILE_STORAGE (depends on: companies, users) - file upload metadata
CREATE TABLE IF NOT EXISTS public.file_storage (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  uploaded_by INTEGER NULL,
  file_name VARCHAR(500) NOT NULL,
  file_type VARCHAR(100) NULL,
  file_size INTEGER NULL,
  file_url TEXT NOT NULL,
  related_table VARCHAR(100) NULL,
  related_id INTEGER NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT file_storage_pkey PRIMARY KEY (id),
  CONSTRAINT file_storage_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT file_storage_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES users (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_file_storage_company ON public.file_storage (company_id);
CREATE INDEX IF NOT EXISTS idx_file_storage_related ON public.file_storage (related_table, related_id);


-- ============================================================================
-- SECTION 13: LEDGER TABLE (Accounting)
-- ============================================================================

-- 35. LEDGER_ENTRIES (depends on: companies)
CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  entity_type VARCHAR(50) NOT NULL,           -- 'customer' or 'supplier'
  entity_id INTEGER NOT NULL,                 -- customer_id or supplier_id
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT NOT NULL,
  reference_type VARCHAR(50) NOT NULL,        -- 'payment', 'expense', 'sale', 'sales_invoice'
  reference_id INTEGER NULL,
  debit NUMERIC(15, 2) NULL DEFAULT 0,        -- Money owed
  credit NUMERIC(15, 2) NULL DEFAULT 0,       -- Money paid
  payment_status VARCHAR(50) NULL DEFAULT 'pending',
  payment_method VARCHAR(50) NULL,
  notes TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ledger_entries_pkey PRIMARY KEY (id),
  CONSTRAINT ledger_entries_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT ledger_entries_entity_type_check CHECK (entity_type IN ('customer', 'supplier')),
  CONSTRAINT ledger_entries_payment_status_check CHECK (payment_status IN ('paid', 'pending', 'partial'))
);

CREATE INDEX IF NOT EXISTS idx_ledger_company_id ON public.ledger_entries (company_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entity ON public.ledger_entries (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_ledger_date ON public.ledger_entries (entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_reference ON public.ledger_entries (reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_ledger_status ON public.ledger_entries (payment_status);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_company_entity ON public.ledger_entries (company_id, entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_reference ON public.ledger_entries (reference_type, reference_id);


-- ============================================================================
-- SECTION 14: SYSTEM TABLES
-- ============================================================================

-- 36. AUDIT_LOGS (depends on: companies, users)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  user_id INTEGER NULL,
  action VARCHAR(100) NOT NULL,
  table_name VARCHAR(100) NOT NULL,
  record_id INTEGER NULL,
  old_values JSONB NULL,
  new_values JSONB NULL,
  ip_address VARCHAR(50) NULL,
  user_agent TEXT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT audit_logs_pkey PRIMARY KEY (id),
  CONSTRAINT audit_logs_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id)
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_company_id ON public.audit_logs (company_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_name ON public.audit_logs (table_name);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at);


-- 37. NOTIFICATIONS (depends on: companies, users)
CREATE TABLE IF NOT EXISTS public.notifications (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) NULL,
  is_read BOOLEAN NULL DEFAULT false,
  read_at TIMESTAMPTZ NULL,
  related_table VARCHAR(100) NULL,
  related_id INTEGER NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT notifications_pkey PRIMARY KEY (id),
  CONSTRAINT notifications_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE,
  CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, is_read);


-- 38. SETTINGS (depends on: companies)
CREATE TABLE IF NOT EXISTS public.settings (
  id SERIAL NOT NULL,
  company_id INTEGER NOT NULL,
  category VARCHAR(100) NOT NULL,
  key VARCHAR(100) NOT NULL,
  value JSONB NOT NULL,
  created_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT settings_pkey PRIMARY KEY (id),
  CONSTRAINT settings_company_id_category_key_key UNIQUE (company_id, category, key),
  CONSTRAINT settings_company_id_fkey FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_settings_company ON public.settings (company_id);


-- ============================================================================
-- SECTION 15: TRIGGERS - updated_at auto-update
-- ============================================================================

DROP TRIGGER IF EXISTS update_companies_updated_at ON companies;
CREATE TRIGGER update_companies_updated_at
  BEFORE UPDATE ON companies FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_departments_updated_at ON departments;
CREATE TRIGGER update_departments_updated_at
  BEFORE UPDATE ON departments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_designations_updated_at ON designations;
CREATE TRIGGER update_designations_updated_at
  BEFORE UPDATE ON designations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_employees_updated_at ON employees;
CREATE TRIGGER update_employees_updated_at
  BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_customers_updated_at ON customers;
CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_suppliers_updated_at ON suppliers;
CREATE TRIGGER update_suppliers_updated_at
  BEFORE UPDATE ON suppliers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_hardware_updated_at ON hardware;
CREATE TRIGGER update_hardware_updated_at
  BEFORE UPDATE ON hardware FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_hardware_products_updated_at ON hardware_products;
CREATE TRIGGER update_hardware_products_updated_at
  BEFORE UPDATE ON hardware_products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_services_updated_at ON services;
CREATE TRIGGER update_services_updated_at
  BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_sales_invoices_updated_at ON sales_invoices;
CREATE TRIGGER update_sales_invoices_updated_at
  BEFORE UPDATE ON sales_invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_purchase_invoices_updated_at ON purchase_invoices;
CREATE TRIGGER update_purchase_invoices_updated_at
  BEFORE UPDATE ON purchase_invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_expenses_updated_at ON expenses;
CREATE TRIGGER update_expenses_updated_at
  BEFORE UPDATE ON expenses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_payroll_updated_at ON payroll;
CREATE TRIGGER update_payroll_updated_at
  BEFORE UPDATE ON payroll FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_projects_updated_at ON projects;
CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_invoices_updated_at ON invoices;
CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_customer_invoices_updated_at ON customer_invoices;
CREATE TRIGGER update_customer_invoices_updated_at
  BEFORE UPDATE ON customer_invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_customer_payment_methods_updated_at ON customer_payment_methods;
CREATE TRIGGER update_customer_payment_methods_updated_at
  BEFORE UPDATE ON customer_payment_methods FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_vendors_updated_at ON vendors;
CREATE TRIGGER update_vendors_updated_at
  BEFORE UPDATE ON vendors FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- ============================================================================
-- SECTION 16: BUSINESS LOGIC FUNCTIONS
-- ============================================================================

-- Generate sales invoice number (INV-YYYY-0001 format)
CREATE OR REPLACE FUNCTION generate_sales_invoice_number(p_company_id INTEGER)
RETURNS VARCHAR AS $$
DECLARE
    v_year VARCHAR(4);
    v_next_number INTEGER;
    v_invoice_number VARCHAR(100);
BEGIN
    v_year := TO_CHAR(CURRENT_DATE, 'YYYY');
    SELECT COUNT(*) + 1 INTO v_next_number
    FROM sales_invoices
    WHERE company_id = p_company_id
    AND EXTRACT(YEAR FROM issue_date) = EXTRACT(YEAR FROM CURRENT_DATE);
    v_invoice_number := 'INV-' || v_year || '-' || LPAD(v_next_number::TEXT, 4, '0');
    RETURN v_invoice_number;
END;
$$ LANGUAGE plpgsql;

-- Generate purchase invoice number (PINV-YYYY-0001 format)
CREATE OR REPLACE FUNCTION generate_purchase_invoice_number(p_company_id INTEGER)
RETURNS VARCHAR AS $$
DECLARE
    v_year VARCHAR(4);
    v_next_number INTEGER;
    v_invoice_number VARCHAR(100);
BEGIN
    v_year := TO_CHAR(CURRENT_DATE, 'YYYY');
    SELECT COUNT(*) + 1 INTO v_next_number
    FROM purchase_invoices
    WHERE company_id = p_company_id
    AND EXTRACT(YEAR FROM invoice_date) = EXTRACT(YEAR FROM CURRENT_DATE);
    v_invoice_number := 'PINV-' || v_year || '-' || LPAD(v_next_number::TEXT, 4, '0');
    RETURN v_invoice_number;
END;
$$ LANGUAGE plpgsql;

-- Auto-create ledger entry when payment is received (PAYMENT IN)
CREATE OR REPLACE FUNCTION create_ledger_entry_on_payment()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO ledger_entries (
        company_id, entity_type, entity_id, entry_date, description,
        reference_type, reference_id, debit, credit,
        payment_status, payment_method, notes
    ) VALUES (
        NEW.company_id, 'customer', NEW.customer_id, NEW.payment_date,
        'PR from customer', 'payment', NEW.id,
        0, NEW.amount, 'paid', NEW.payment_method, NEW.description
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-update customer stats when payment is received
CREATE OR REPLACE FUNCTION create_customer_ledger_on_payment()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE customers SET
        total_spend = COALESCE(total_spend, 0),
        transaction_count = COALESCE(transaction_count, 0) + 1,
        last_payment_date = NEW.payment_date,
        first_payment_date = COALESCE(first_payment_date, NEW.payment_date)
    WHERE id = NEW.customer_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-create ledger entry when sales invoice is created
CREATE OR REPLACE FUNCTION create_ledger_entry_on_sale()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO ledger_entries (
        company_id, entity_type, entity_id, entry_date, description,
        reference_type, reference_id, debit, credit,
        payment_status, payment_method, notes
    ) VALUES (
        NEW.company_id, 'customer', NEW.customer_id, NEW.issue_date,
        'SO - ' || NEW.invoice_number, 'sales_invoice', NEW.id,
        NEW.total_amount, 0,
        CASE WHEN NEW.payment_status = 'unpaid' THEN 'pending' ELSE NEW.payment_status END,
        NULL, NEW.notes
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-update customer stats when sale is made
CREATE OR REPLACE FUNCTION create_customer_ledger_on_sale()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE customers SET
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

-- Auto-create supplier ledger entry when expense is created (PAYMENT OUT)
CREATE OR REPLACE FUNCTION create_supplier_ledger_on_expense()
RETURNS TRIGGER AS $$
DECLARE
    v_supplier_id INTEGER;
    v_vendor_name VARCHAR(255);
BEGIN
    v_vendor_name := COALESCE(NEW.remarks, NEW.description, 'Unknown Vendor');

    SELECT id INTO v_supplier_id
    FROM suppliers
    WHERE company_id = NEW.company_id
    AND LOWER(name) = LOWER(SUBSTRING(v_vendor_name FROM 1 FOR 255))
    LIMIT 1;

    IF v_supplier_id IS NULL THEN
        INSERT INTO suppliers (company_id, name, supplier_type, total_purchases, transaction_count)
        VALUES (NEW.company_id, SUBSTRING(v_vendor_name FROM 1 FOR 255), 'regular', 0, 0)
        RETURNING id INTO v_supplier_id;
    END IF;

    INSERT INTO ledger_entries (
        company_id, entity_type, entity_id, entry_date, description,
        reference_type, reference_id, debit, credit,
        payment_status, payment_method, notes
    ) VALUES (
        NEW.company_id, 'supplier', v_supplier_id, NEW.expense_date,
        'Expense: ' || NEW.title, 'expense', NEW.id,
        NEW.amount, 0, NEW.payment_status, NEW.payment_method, NEW.description
    );

    UPDATE suppliers SET
        total_purchases = COALESCE(total_purchases, 0) + NEW.amount,
        transaction_count = COALESCE(transaction_count, 0) + 1,
        last_transaction_date = NEW.expense_date,
        first_transaction_date = COALESCE(first_transaction_date, NEW.expense_date)
    WHERE id = v_supplier_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- ============================================================================
-- SECTION 17: BUSINESS LOGIC TRIGGERS
-- ============================================================================

-- Payment received -> auto-create ledger entry
DROP TRIGGER IF EXISTS trigger_create_ledger_on_payment ON payments;
CREATE TRIGGER trigger_create_ledger_on_payment
  AFTER INSERT ON payments FOR EACH ROW EXECUTE FUNCTION create_ledger_entry_on_payment();

-- Payment received -> auto-update customer stats
DROP TRIGGER IF EXISTS trigger_customer_ledger_on_payment ON payments;
CREATE TRIGGER trigger_customer_ledger_on_payment
  AFTER INSERT ON payments FOR EACH ROW EXECUTE FUNCTION create_customer_ledger_on_payment();

-- Sales invoice created -> auto-create ledger entry
DROP TRIGGER IF EXISTS trigger_create_ledger_on_sale ON sales_invoices;
CREATE TRIGGER trigger_create_ledger_on_sale
  AFTER INSERT ON sales_invoices FOR EACH ROW EXECUTE FUNCTION create_ledger_entry_on_sale();

-- Sale created -> auto-update customer stats
DROP TRIGGER IF EXISTS trigger_customer_ledger_on_sale ON sales;
CREATE TRIGGER trigger_customer_ledger_on_sale
  AFTER INSERT ON sales FOR EACH ROW EXECUTE FUNCTION create_customer_ledger_on_sale();

-- Expense created -> auto-create supplier ledger entry
DROP TRIGGER IF EXISTS trigger_supplier_ledger_on_expense ON expenses;
CREATE TRIGGER trigger_supplier_ledger_on_expense
  AFTER INSERT ON expenses FOR EACH ROW EXECUTE FUNCTION create_supplier_ledger_on_expense();


-- ============================================================================
-- SECTION 18: DISABLE RLS (Security handled at application level)
-- ============================================================================

ALTER TABLE IF EXISTS public.hardware DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.services DISABLE ROW LEVEL SECURITY;


-- ============================================================================
-- DONE! All 38 tables, 7 functions, 25 triggers, and 75+ indexes created.
-- ============================================================================
--
-- TABLE RELATIONSHIP SUMMARY:
-- ============================================================================
--
--  companies (root)
--    |-- users (company_id -> companies.id)
--    |-- departments (company_id -> companies.id)
--    |     |-- designations (department_id -> departments.id)
--    |-- employees (company_id, user_id -> users, department_id -> departments, designation_id -> designations)
--    |     |-- attendance (employee_id -> employees.id)
--    |     |-- payroll (employee_id -> employees.id, expense_id -> expenses.id)
--    |-- customers (company_id -> companies.id)
--    |     |-- sales (customer_id -> customers.id)
--    |     |     |-- sale_items (sale_id -> sales.id, product_id -> products.id)
--    |     |     |-- sale_hardware_items (sale_id -> sales.id, hardware_id -> hardware.id)
--    |     |-- sales_invoices (customer_id -> customers.id, created_by -> users.id)
--    |     |     |-- sales_invoice_items (invoice_id -> sales_invoices.id)
--    |     |     |-- sales_invoice_hardware (invoice_id -> sales_invoices.id, hardware_product_id -> hardware_products.id)
--    |     |     |-- sales_invoice_software (invoice_id -> sales_invoices.id, product_id -> products.id)
--    |     |-- payments (customer_id -> customers.id, invoice_id -> sales_invoices.id)
--    |     |-- customer_invoices (customer_id -> customers.id)
--    |     |-- customer_payments (customer_id -> customers.id)
--    |     |-- customer_payment_methods (customer_id -> customers.id)
--    |-- suppliers (company_id -> companies.id)
--    |     |-- purchase_invoices (supplier_id -> suppliers.id)
--    |     |     |-- purchase_invoice_items (invoice_id -> purchase_invoices.id)
--    |-- vendors (company_id -> companies.id)
--    |-- products (company_id -> companies.id)
--    |-- hardware (company_id -> companies.id)
--    |-- hardware_products (company_id -> companies.id)
--    |-- services (company_id -> companies.id)
--    |-- projects (company_id -> companies.id)
--    |     |-- invoices (project_id -> projects.id)
--    |           |-- income (invoice_id -> invoices.id)
--    |-- expense_categories (company_id -> companies.id)
--    |     |-- expenses (category_id -> expense_categories.id, employee_id -> employees.id)
--    |           |-- expense_hardware (expense_id -> expenses.id, hardware_product_id -> hardware_products.id)
--    |-- ledger_entries (company_id -> companies.id) [entity_type + entity_id = polymorphic FK]
--    |-- audit_logs (company_id -> companies.id, user_id -> users.id)
--    |-- notifications (company_id -> companies.id, user_id -> users.id)
--    |-- settings (company_id -> companies.id)
--    |-- file_storage (company_id -> companies.id, uploaded_by -> users.id)
--
-- ============================================================================

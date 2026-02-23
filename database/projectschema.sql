create table public.attendance (
  id serial not null,
  company_id integer not null,
  employee_id integer not null,
  date date not null,
  check_in_time timestamp with time zone null,
  break_start_time timestamp with time zone null,
  break_end_time timestamp with time zone null,
  check_out_time timestamp with time zone null,
  arrival_status character varying(20) null,
  total_hours numeric(5, 2) null,
  extra_hours numeric(5, 2) null default 0,
  status character varying(20) null default 'present'::character varying,
  remarks text null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint attendance_pkey primary key (id),
  constraint attendance_company_id_employee_id_date_key unique (company_id, employee_id, date),
  constraint attendance_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint attendance_employee_id_fkey foreign KEY (employee_id) references employees (id) on delete CASCADE,
  constraint attendance_arrival_status_check check (
    (
      (arrival_status)::text = any (
        (
          array[
            'on_time'::character varying,
            'late'::character varying,
            'half_day'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint attendance_status_check check (
    (
      (status)::text = any (
        (
          array[
            'present'::character varying,
            'absent'::character varying,
            'leave'::character varying,
            'half_day'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_attendance_company_id on public.attendance using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_attendance_employee_id on public.attendance using btree (employee_id) TABLESPACE pg_default;

create index IF not exists idx_attendance_date on public.attendance using btree (date) TABLESPACE pg_default;


create table public.audit_logs (
  id serial not null,
  company_id integer not null,
  user_id integer null,
  action character varying(100) not null,
  table_name character varying(100) not null,
  record_id integer null,
  old_values jsonb null,
  new_values jsonb null,
  ip_address character varying(50) null,
  user_agent text null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint audit_logs_pkey primary key (id),
  constraint audit_logs_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint audit_logs_user_id_fkey foreign KEY (user_id) references users (id)
) TABLESPACE pg_default;

create index IF not exists idx_audit_logs_company_id on public.audit_logs using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_audit_logs_table_name on public.audit_logs using btree (table_name) TABLESPACE pg_default;

create index IF not exists idx_audit_logs_created_at on public.audit_logs using btree (created_at) TABLESPACE pg_default;

create table public.companies (
  id serial not null,
  name character varying(255) not null,
  logo_url text null,
  email character varying(255) not null,
  phone character varying(50) null,
  address text null,
  city character varying(100) null,
  country character varying(100) null,
  timezone character varying(50) not null default 'Asia/Karachi'::character varying,
  currency character varying(10) not null default 'PKR'::character varying,
  fiscal_year_start date null,
  date_format character varying(20) null default 'DD/MM/YYYY'::character varying,
  time_format character varying(10) null default '24h'::character varying,
  status character varying(20) null default 'active'::character varying,
  subscription_plan character varying(50) null,
  subscription_expires_at timestamp with time zone null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint companies_pkey primary key (id),
  constraint companies_email_key unique (email),
  constraint companies_status_check check (
    (
      (status)::text = any (
        (
          array[
            'active'::character varying,
            'inactive'::character varying,
            'suspended'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_companies_email on public.companies using btree (email) TABLESPACE pg_default;

create index IF not exists idx_companies_status on public.companies using btree (status) TABLESPACE pg_default;

create trigger update_companies_updated_at BEFORE
update on companies for EACH row
execute FUNCTION update_updated_at_column ();

create table public.customers (
  id serial not null,
  company_id integer not null,
  name character varying(255) not null,
  email character varying(255) null,
  phone character varying(50) null,
  address text null,
  business_name character varying(255) null,
  customer_type character varying(50) null default 'regular'::character varying,
  total_spend numeric(15, 2) null default 0,
  transaction_count integer null default 0,
  payment_status character varying(50) null default 'good_standing'::character varying,
  first_payment_date timestamp with time zone null,
  last_payment_date timestamp with time zone null,
  customer_since timestamp with time zone null default CURRENT_TIMESTAMP,
  remarks text null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint customers_pkey primary key (id),
  constraint customers_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint customers_customer_type_check check (
    (
      (customer_type)::text = any (
        (
          array[
            'regular'::character varying,
            'premium'::character varying,
            'vip'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint customers_payment_status_check check (
    (
      (payment_status)::text = any (
        (
          array[
            'good_standing'::character varying,
            'payment_due'::character varying,
            'overdue'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_customers_company_id on public.customers using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_customers_email on public.customers using btree (email) TABLESPACE pg_default;

create index IF not exists idx_customers_phone on public.customers using btree (phone) TABLESPACE pg_default;

create index IF not exists idx_customers_type on public.customers using btree (company_id, customer_type) TABLESPACE pg_default;

create trigger update_customers_updated_at BEFORE
update on customers for EACH row
execute FUNCTION update_updated_at_column ();

create table public.departments (
  id serial not null,
  company_id integer not null,
  name character varying(255) not null,
  code character varying(50) null,
  head_id integer null,
  description text null,
  status character varying(20) null default 'active'::character varying,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint departments_pkey primary key (id),
  constraint departments_company_id_name_key unique (company_id, name),
  constraint departments_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint departments_status_check check (
    (
      (status)::text = any (
        (
          array[
            'active'::character varying,
            'inactive'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_departments_company_id on public.departments using btree (company_id) TABLESPACE pg_default;

create trigger update_departments_updated_at BEFORE
update on departments for EACH row
execute FUNCTION update_updated_at_column ();

create table public.designations (
  id serial not null,
  company_id integer not null,
  department_id integer null,
  name character varying(255) not null,
  code character varying(50) null,
  level character varying(50) null,
  description text null,
  status character varying(20) null default 'active'::character varying,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint designations_pkey primary key (id),
  constraint designations_company_id_name_key unique (company_id, name),
  constraint designations_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint designations_department_id_fkey foreign KEY (department_id) references departments (id) on delete set null,
  constraint designations_status_check check (
    (
      (status)::text = any (
        (
          array[
            'active'::character varying,
            'inactive'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_designations_company_id on public.designations using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_designations_department_id on public.designations using btree (department_id) TABLESPACE pg_default;

create trigger update_designations_updated_at BEFORE
update on designations for EACH row
execute FUNCTION update_updated_at_column ();


create table public.employees (
  id serial not null,
  company_id integer not null,
  user_id integer null,
  employee_id character varying(50) not null,
  title character varying(10) null,
  first_name character varying(100) not null,
  last_name character varying(100) not null,
  gender character varying(10) null,
  date_of_birth date null,
  phone character varying(50) null,
  email character varying(255) null,
  address text null,
  city character varying(100) null,
  country character varying(100) null,
  department_id integer null,
  designation_id integer null,
  date_of_joining date null,
  base_salary numeric(15, 2) null default 0,
  allowances jsonb null default '{}'::jsonb,
  deductions jsonb null default '{}'::jsonb,
  picture_url text null,
  id_type character varying(50) null,
  id_number character varying(100) null,
  cv_url text null,
  status character varying(20) null default 'active'::character varying,
  remarks text null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint employees_pkey primary key (id),
  constraint employees_company_id_employee_id_key unique (company_id, employee_id),
  constraint employees_user_id_key unique (user_id),
  constraint employees_designation_id_fkey foreign KEY (designation_id) references designations (id) on delete set null,
  constraint employees_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint employees_user_id_fkey foreign KEY (user_id) references users (id) on delete set null,
  constraint employees_department_id_fkey foreign KEY (department_id) references departments (id) on delete set null,
  constraint employees_status_check check (
    (
      (status)::text = any (
        (
          array[
            'active'::character varying,
            'inactive'::character varying,
            'terminated'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint employees_gender_check check (
    (
      (gender)::text = any (
        (
          array[
            'male'::character varying,
            'female'::character varying,
            'other'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint employees_id_type_check check (
    (
      (id_type)::text = any (
        (
          array[
            'cnic'::character varying,
            'passport'::character varying,
            'driving_license'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint employees_title_check check (
    (
      (title)::text = any (
        (
          array[
            'Mr'::character varying,
            'Mrs'::character varying,
            'Ms'::character varying,
            'Dr'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_employees_company_id on public.employees using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_employees_department_id on public.employees using btree (department_id) TABLESPACE pg_default;

create index IF not exists idx_employees_status on public.employees using btree (status) TABLESPACE pg_default;

create trigger update_employees_updated_at BEFORE
update on employees for EACH row
execute FUNCTION update_updated_at_column ();


create table public.expense_categories (
  id serial not null,
  company_id integer not null,
  name character varying(100) not null,
  description text null,
  is_active boolean null default true,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint expense_categories_pkey primary key (id),
  constraint expense_categories_company_id_name_key unique (company_id, name),
  constraint expense_categories_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_expense_categories_company on public.expense_categories using btree (company_id, is_active) TABLESPACE pg_default;


create table public.expense_hardware (
  id serial not null,
  company_id integer not null,
  expense_id integer not null,
  hardware_product_id integer null,
  hardware_name character varying(255) not null,
  quantity integer null default 1,
  unit_cost numeric(15, 2) not null,
  total_cost numeric(15, 2) not null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint expense_hardware_pkey primary key (id),
  constraint expense_hardware_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint expense_hardware_expense_id_fkey foreign KEY (expense_id) references expenses (id) on delete CASCADE,
  constraint expense_hardware_hardware_product_id_fkey foreign KEY (hardware_product_id) references hardware_products (id) on delete set null
) TABLESPACE pg_default;

create index IF not exists idx_expense_hardware_expense on public.expense_hardware using btree (expense_id) TABLESPACE pg_default;


create table public.expenses (
  id serial not null,
  company_id integer not null,
  title character varying(255) not null,
  category_id integer null,
  amount numeric(15, 2) not null,
  payment_method character varying(50) null,
  transaction_id character varying(255) null,
  bank_name character varying(255) null,
  expense_date date not null default CURRENT_DATE,
  employee_id integer null,
  description text null,
  remarks text null,
  receipt_url text null,
  invoice_url text null,
  created_by integer null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  status character varying(20) null default 'pending'::character varying,
  payment_status character varying(50) null default 'pending'::character varying,
  constraint expenses_pkey primary key (id),
  constraint expenses_category_id_fkey foreign KEY (category_id) references expense_categories (id) on delete set null,
  constraint expenses_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint expenses_created_by_fkey foreign KEY (created_by) references users (id),
  constraint expenses_employee_id_fkey foreign KEY (employee_id) references employees (id) on delete set null
) TABLESPACE pg_default;

create index IF not exists idx_expenses_company_id on public.expenses using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_category_id on public.expenses using btree (category_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_date on public.expenses using btree (expense_date desc) TABLESPACE pg_default;

create index IF not exists idx_expenses_employee_id on public.expenses using btree (employee_id) TABLESPACE pg_default;

create index IF not exists idx_expenses_status on public.expenses using btree (status) TABLESPACE pg_default;

create trigger trigger_supplier_ledger_on_expense
after INSERT on expenses for EACH row
execute FUNCTION create_supplier_ledger_on_expense ();

create trigger update_expenses_updated_at BEFORE
update on expenses for EACH row
execute FUNCTION update_updated_at_column ();

create table public.hardware_products (
  id serial not null,
  company_id integer not null,
  name character varying(255) not null,
  category character varying(100) null,
  description text null,
  cost_price numeric(15, 2) null default 0,
  selling_price numeric(15, 2) null default 0,
  stock_quantity integer null default 0,
  is_active boolean null default true,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint hardware_products_pkey primary key (id),
  constraint hardware_products_company_id_name_key unique (company_id, name),
  constraint hardware_products_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_hardware_products_company_id on public.hardware_products using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_hardware_products_category on public.hardware_products using btree (category) TABLESPACE pg_default;

create trigger update_hardware_products_updated_at BEFORE
update on hardware_products for EACH row
execute FUNCTION update_updated_at_column ();

create table public.ledger_entries (
  id serial not null,
  company_id integer not null,
  entity_type character varying(50) not null,
  entity_id integer not null,
  entry_date date not null default CURRENT_DATE,
  description text not null,
  reference_type character varying(50) not null,
  reference_id integer null,
  debit numeric(15, 2) null default 0,
  credit numeric(15, 2) null default 0,
  payment_status character varying(50) null default 'pending'::character varying,
  payment_method character varying(50) null,
  notes text null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint ledger_entries_pkey primary key (id),
  constraint ledger_entries_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint ledger_entries_entity_type_check check (
    (
      (entity_type)::text = any (
        (
          array[
            'customer'::character varying,
            'supplier'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint ledger_entries_payment_status_check check (
    (
      (payment_status)::text = any (
        (
          array[
            'paid'::character varying,
            'pending'::character varying,
            'partial'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_ledger_company_id on public.ledger_entries using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_ledger_entity on public.ledger_entries using btree (entity_type, entity_id) TABLESPACE pg_default;

create index IF not exists idx_ledger_date on public.ledger_entries using btree (entry_date desc) TABLESPACE pg_default;

create index IF not exists idx_ledger_reference on public.ledger_entries using btree (reference_type, reference_id) TABLESPACE pg_default;

create index IF not exists idx_ledger_status on public.ledger_entries using btree (payment_status) TABLESPACE pg_default;


create table public.notifications (
  id serial not null,
  company_id integer not null,
  user_id integer not null,
  title character varying(255) not null,
  message text not null,
  type character varying(50) null,
  is_read boolean null default false,
  read_at timestamp with time zone null,
  related_table character varying(100) null,
  related_id integer null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint notifications_pkey primary key (id),
  constraint notifications_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint notifications_user_id_fkey foreign KEY (user_id) references users (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_notifications_user on public.notifications using btree (user_id, is_read) TABLESPACE pg_default;


create table public.payments (
  id serial not null,
  company_id integer not null,
  customer_id integer not null,
  invoice_id integer null,
  amount numeric(15, 2) not null,
  payment_method character varying(50) not null,
  transaction_id character varying(255) null,
  bank_name character varying(255) null,
  payment_date date not null default CURRENT_DATE,
  description text null,
  receipt_url text null,
  created_by integer null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint payments_pkey primary key (id),
  constraint payments_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint payments_created_by_fkey foreign KEY (created_by) references users (id),
  constraint payments_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete RESTRICT,
  constraint payments_invoice_id_fkey foreign KEY (invoice_id) references sales_invoices (id) on delete set null
) TABLESPACE pg_default;

create index IF not exists idx_payments_company_id on public.payments using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_payments_customer_id on public.payments using btree (customer_id) TABLESPACE pg_default;

create index IF not exists idx_payments_invoice_id on public.payments using btree (invoice_id) TABLESPACE pg_default;

create index IF not exists idx_payments_date on public.payments using btree (payment_date desc) TABLESPACE pg_default;

create trigger trigger_create_ledger_on_payment
after INSERT on payments for EACH row
execute FUNCTION create_ledger_entry_on_payment ();

create trigger trigger_customer_ledger_on_payment
after INSERT on payments for EACH row
execute FUNCTION create_customer_ledger_on_payment ();


create table public.payroll (
  id serial not null,
  company_id integer not null,
  employee_id integer not null,
  month integer not null,
  year integer not null,
  base_salary numeric(15, 2) not null,
  allowances jsonb null default '{}'::jsonb,
  deductions jsonb null default '{}'::jsonb,
  overtime_amount numeric(15, 2) null default 0,
  bonus numeric(15, 2) null default 0,
  gross_salary numeric(15, 2) not null,
  total_deductions numeric(15, 2) null default 0,
  net_salary numeric(15, 2) not null,
  payment_method character varying(50) null,
  transaction_id character varying(255) null,
  payment_date date null,
  status character varying(50) null default 'pending'::character varying,
  working_days integer null,
  present_days integer null,
  absent_days integer null,
  expense_id integer null,
  remarks text null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  overtime_hours numeric(10, 2) null default 0,
  total_hours numeric(10, 2) null,
  late_days integer null default 0,
  constraint payroll_pkey primary key (id),
  constraint payroll_company_id_employee_id_month_year_key unique (company_id, employee_id, month, year),
  constraint payroll_employee_id_fkey foreign KEY (employee_id) references employees (id) on delete CASCADE,
  constraint payroll_expense_id_fkey foreign KEY (expense_id) references expenses (id) on delete set null,
  constraint payroll_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint payroll_month_check check (
    (
      (month >= 1)
      and (month <= 12)
    )
  ),
  constraint payroll_status_check check (
    (
      (status)::text = any (
        (
          array[
            'pending'::character varying,
            'paid'::character varying,
            'cancelled'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_payroll_company_id on public.payroll using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_payroll_employee_id on public.payroll using btree (employee_id) TABLESPACE pg_default;

create index IF not exists idx_payroll_period on public.payroll using btree (month, year) TABLESPACE pg_default;

create index IF not exists idx_payroll_status on public.payroll using btree (status) TABLESPACE pg_default;

create index IF not exists idx_payroll_payment_date on public.payroll using btree (payment_date) TABLESPACE pg_default;

create trigger update_payroll_updated_at BEFORE
update on payroll for EACH row
execute FUNCTION update_updated_at_column ();

create table public.payroll (
  id serial not null,
  company_id integer not null,
  employee_id integer not null,
  month integer not null,
  year integer not null,
  base_salary numeric(15, 2) not null,
  allowances jsonb null default '{}'::jsonb,
  deductions jsonb null default '{}'::jsonb,
  overtime_amount numeric(15, 2) null default 0,
  bonus numeric(15, 2) null default 0,
  gross_salary numeric(15, 2) not null,
  total_deductions numeric(15, 2) null default 0,
  net_salary numeric(15, 2) not null,
  payment_method character varying(50) null,
  transaction_id character varying(255) null,
  payment_date date null,
  status character varying(50) null default 'pending'::character varying,
  working_days integer null,
  present_days integer null,
  absent_days integer null,
  expense_id integer null,
  remarks text null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  overtime_hours numeric(10, 2) null default 0,
  total_hours numeric(10, 2) null,
  late_days integer null default 0,
  constraint payroll_pkey primary key (id),
  constraint payroll_company_id_employee_id_month_year_key unique (company_id, employee_id, month, year),
  constraint payroll_employee_id_fkey foreign KEY (employee_id) references employees (id) on delete CASCADE,
  constraint payroll_expense_id_fkey foreign KEY (expense_id) references expenses (id) on delete set null,
  constraint payroll_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint payroll_month_check check (
    (
      (month >= 1)
      and (month <= 12)
    )
  ),
  constraint payroll_status_check check (
    (
      (status)::text = any (
        (
          array[
            'pending'::character varying,
            'paid'::character varying,
            'cancelled'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_payroll_company_id on public.payroll using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_payroll_employee_id on public.payroll using btree (employee_id) TABLESPACE pg_default;

create index IF not exists idx_payroll_period on public.payroll using btree (month, year) TABLESPACE pg_default;

create index IF not exists idx_payroll_status on public.payroll using btree (status) TABLESPACE pg_default;

create index IF not exists idx_payroll_payment_date on public.payroll using btree (payment_date) TABLESPACE pg_default;

create trigger update_payroll_updated_at BEFORE
update on payroll for EACH row
execute FUNCTION update_updated_at_column ();



create table public.purchase_invoice_items (
  id serial not null,
  invoice_id integer not null,
  item_type character varying(50) not null,
  item_id integer null,
  description text not null,
  quantity numeric(10, 2) null default 1,
  unit_price numeric(15, 2) not null,
  amount numeric(15, 2) not null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint purchase_invoice_items_pkey primary key (id),
  constraint purchase_invoice_items_invoice_id_fkey foreign KEY (invoice_id) references purchase_invoices (id) on delete CASCADE,
  constraint purchase_invoice_items_item_type_check check (
    (
      (item_type)::text = any (
        (
          array[
            'product'::character varying,
            'service'::character varying,
            'hardware'::character varying,
            'expense'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_purchase_invoice_items_invoice_id on public.purchase_invoice_items using btree (invoice_id) TABLESPACE pg_default;


create table public.purchase_invoices (
  id serial not null,
  company_id integer not null,
  supplier_id integer null,
  invoice_number character varying(50) not null,
  invoice_date date not null default CURRENT_DATE,
  vendor_name character varying(255) not null,
  vendor_email character varying(255) null,
  vendor_phone character varying(50) null,
  subtotal numeric(15, 2) null default 0,
  tax_percentage numeric(5, 2) null default 0,
  tax_amount numeric(15, 2) null default 0,
  total_amount numeric(15, 2) not null,
  payment_method character varying(50) not null,
  payment_status character varying(50) null default 'paid'::character varying,
  paid_amount numeric(15, 2) null default 0,
  notes text null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint purchase_invoices_pkey primary key (id),
  constraint purchase_invoices_invoice_number_key unique (invoice_number),
  constraint purchase_invoices_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint purchase_invoices_supplier_id_fkey foreign KEY (supplier_id) references suppliers (id) on delete set null,
  constraint purchase_invoices_payment_status_check check (
    (
      (payment_status)::text = any (
        (
          array[
            'paid'::character varying,
            'unpaid'::character varying,
            'partial'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_purchase_invoices_company_id on public.purchase_invoices using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_purchase_invoices_supplier_id on public.purchase_invoices using btree (supplier_id) TABLESPACE pg_default;

create index IF not exists idx_purchase_invoices_invoice_number on public.purchase_invoices using btree (invoice_number) TABLESPACE pg_default;

create index IF not exists idx_purchase_invoices_invoice_date on public.purchase_invoices using btree (invoice_date desc) TABLESPACE pg_default;

create index IF not exists idx_purchase_invoices_payment_status on public.purchase_invoices using btree (payment_status) TABLESPACE pg_default;

create trigger update_purchase_invoices_updated_at BEFORE
update on purchase_invoices for EACH row
execute FUNCTION update_updated_at_column ();


create table public.sale_hardware_items (
  id serial not null,
  sale_id integer not null,
  hardware_id integer not null,
  hardware_name character varying(255) not null,
  quantity integer not null default 1,
  unit_price numeric(15, 2) not null default 0,
  total_price numeric(15, 2) not null default 0,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint sale_hardware_items_pkey primary key (id),
  constraint sale_hardware_items_hardware_id_fkey foreign KEY (hardware_id) references hardware (id),
  constraint sale_hardware_items_sale_id_fkey foreign KEY (sale_id) references sales (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_sale_hardware_items_sale_id on public.sale_hardware_items using btree (sale_id) TABLESPACE pg_default;


create table public.sale_items (
  id serial not null,
  sale_id integer not null,
  product_id integer not null,
  product_name character varying(255) not null,
  quantity integer null default 1,
  unit_price numeric(12, 2) not null,
  total_price numeric(12, 2) not null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint sale_items_pkey primary key (id),
  constraint sale_items_product_id_fkey foreign KEY (product_id) references products (id),
  constraint sale_items_sale_id_fkey foreign KEY (sale_id) references sales (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_sale_items_sale_id on public.sale_items using btree (sale_id) TABLESPACE pg_default;



create table public.sales (
  id serial not null,
  company_id integer not null,
  sale_id character varying(50) not null,
  customer_id integer not null,
  subscription_type character varying(20) not null,
  subtotal numeric(12, 2) null default 0,
  discount numeric(12, 2) null default 0,
  total_amount numeric(12, 2) null default 0,
  payment_status character varying(20) null default 'pending'::character varying,
  notes text null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint sales_pkey primary key (id),
  constraint sales_sale_id_key unique (sale_id),
  constraint sales_company_id_fkey foreign KEY (company_id) references companies (id),
  constraint sales_customer_id_fkey foreign KEY (customer_id) references customers (id),
  constraint sales_payment_status_check check (
    (
      (payment_status)::text = any (
        (
          array[
            'pending'::character varying,
            'paid'::character varying,
            'partial'::character varying,
            'cancelled'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint sales_subscription_type_check check (
    (
      (subscription_type)::text = any (
        (
          array[
            'monthly'::character varying,
            'yearly'::character varying,
            'lifetime'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_sales_company_id on public.sales using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_sales_customer_id on public.sales using btree (customer_id) TABLESPACE pg_default;

create index IF not exists idx_sales_payment_status on public.sales using btree (payment_status) TABLESPACE pg_default;

create trigger trigger_customer_ledger_on_sale
after INSERT on sales for EACH row
execute FUNCTION create_customer_ledger_on_sale ();



create table public.sales_invoice_hardware (
  id serial not null,
  company_id integer not null,
  invoice_id integer not null,
  hardware_product_id integer null,
  hardware_name character varying(255) not null,
  quantity integer null default 1,
  unit_price numeric(15, 2) not null,
  total_price numeric(15, 2) not null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint sales_invoice_hardware_pkey primary key (id),
  constraint sales_invoice_hardware_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint sales_invoice_hardware_hardware_product_id_fkey foreign KEY (hardware_product_id) references hardware_products (id) on delete set null,
  constraint sales_invoice_hardware_invoice_id_fkey foreign KEY (invoice_id) references sales_invoices (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_sales_invoice_hardware_invoice on public.sales_invoice_hardware using btree (invoice_id) TABLESPACE pg_default;


create table public.sales_invoice_items (
  id serial not null,
  invoice_id integer not null,
  item_type character varying(50) not null,
  item_id integer null,
  description text not null,
  quantity numeric(10, 2) null default 1,
  unit_price numeric(15, 2) not null,
  amount numeric(15, 2) not null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint sales_invoice_items_pkey primary key (id),
  constraint sales_invoice_items_invoice_id_fkey foreign KEY (invoice_id) references sales_invoices (id) on delete CASCADE,
  constraint sales_invoice_items_item_type_check check (
    (
      (item_type)::text = any (
        (
          array[
            'product'::character varying,
            'service'::character varying,
            'hardware'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_sales_invoice_items_invoice_id on public.sales_invoice_items using btree (invoice_id) TABLESPACE pg_default;



create table public.sales_invoice_software (
  id serial not null,
  company_id integer not null,
  invoice_id integer not null,
  product_id integer null,
  product_name character varying(255) not null,
  subscription_type character varying(50) not null,
  quantity integer null default 1,
  unit_price numeric(15, 2) not null,
  total_price numeric(15, 2) not null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint sales_invoice_software_pkey primary key (id),
  constraint sales_invoice_software_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint sales_invoice_software_invoice_id_fkey foreign KEY (invoice_id) references sales_invoices (id) on delete CASCADE,
  constraint sales_invoice_software_product_id_fkey foreign KEY (product_id) references products (id) on delete set null,
  constraint sales_invoice_software_subscription_type_check check (
    (
      (subscription_type)::text = any (
        (
          array[
            'monthly'::character varying,
            'yearly'::character varying,
            'lifetime'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_sales_invoice_software_invoice on public.sales_invoice_software using btree (invoice_id) TABLESPACE pg_default;


create table public.sales_invoices (
  id serial not null,
  company_id integer not null,
  invoice_number character varying(100) not null,
  customer_id integer not null,
  issue_date date not null default CURRENT_DATE,
  due_date date null,
  subtotal numeric(15, 2) null default 0,
  discount numeric(15, 2) null default 0,
  tax_amount numeric(15, 2) null default 0,
  total_amount numeric(15, 2) not null,
  paid_amount numeric(15, 2) null default 0,
  pending_amount numeric(15, 2) null default 0,
  payment_status character varying(50) null default 'unpaid'::character varying,
  notes text null,
  footer_text text null,
  created_by integer null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint sales_invoices_pkey primary key (id),
  constraint sales_invoices_company_id_invoice_number_key unique (company_id, invoice_number),
  constraint sales_invoices_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint sales_invoices_created_by_fkey foreign KEY (created_by) references users (id),
  constraint sales_invoices_customer_id_fkey foreign KEY (customer_id) references customers (id) on delete RESTRICT,
  constraint sales_invoices_payment_status_check check (
    (
      (payment_status)::text = any (
        (
          array[
            'paid'::character varying,
            'unpaid'::character varying,
            'partial'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_sales_invoices_company_id on public.sales_invoices using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_sales_invoices_customer_id on public.sales_invoices using btree (customer_id) TABLESPACE pg_default;

create index IF not exists idx_sales_invoices_status on public.sales_invoices using btree (payment_status) TABLESPACE pg_default;

create index IF not exists idx_sales_invoices_date on public.sales_invoices using btree (issue_date desc) TABLESPACE pg_default;

create index IF not exists idx_sales_invoices_invoice_number on public.sales_invoices using btree (invoice_number) TABLESPACE pg_default;

create index IF not exists idx_sales_invoices_issue_date on public.sales_invoices using btree (issue_date desc) TABLESPACE pg_default;

create index IF not exists idx_sales_invoices_payment_status on public.sales_invoices using btree (payment_status) TABLESPACE pg_default;

create trigger trigger_create_ledger_on_sale
after INSERT on sales_invoices for EACH row
execute FUNCTION create_ledger_entry_on_sale ();

create trigger update_sales_invoices_updated_at BEFORE
update on sales_invoices for EACH row
execute FUNCTION update_updated_at_column ();


create table public.settings (
  id serial not null,
  company_id integer not null,
  category character varying(100) not null,
  key character varying(100) not null,
  value jsonb not null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint settings_pkey primary key (id),
  constraint settings_company_id_category_key_key unique (company_id, category, key),
  constraint settings_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE
) TABLESPACE pg_default;

create index IF not exists idx_settings_company on public.settings using btree (company_id) TABLESPACE pg_default;



create table public.suppliers (
  id serial not null,
  company_id integer not null,
  name character varying(255) not null,
  email character varying(255) null,
  phone character varying(50) null,
  address text null,
  business_name character varying(255) null,
  supplier_type character varying(50) null default 'regular'::character varying,
  total_purchases numeric(15, 2) null default 0,
  transaction_count integer null default 0,
  payment_status character varying(50) null default 'good_standing'::character varying,
  first_transaction_date timestamp with time zone null,
  last_transaction_date timestamp with time zone null,
  supplier_since timestamp with time zone null default CURRENT_TIMESTAMP,
  remarks text null,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint suppliers_pkey primary key (id),
  constraint suppliers_company_id_name_key unique (company_id, name),
  constraint suppliers_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint suppliers_payment_status_check check (
    (
      (payment_status)::text = any (
        (
          array[
            'good_standing'::character varying,
            'payment_due'::character varying,
            'overdue'::character varying
          ]
        )::text[]
      )
    )
  ),
  constraint suppliers_supplier_type_check check (
    (
      (supplier_type)::text = any (
        (
          array[
            'regular'::character varying,
            'preferred'::character varying,
            'one_time'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_suppliers_company_id on public.suppliers using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_suppliers_email on public.suppliers using btree (email) TABLESPACE pg_default;


create table public.users (
  id serial not null,
  company_id integer not null,
  email character varying(255) not null,
  password character varying(255) not null,
  role character varying(50) null default 'user'::character varying,
  is_active boolean null default true,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint users_pkey primary key (id),
  constraint users_company_id_email_key unique (company_id, email),
  constraint users_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE,
  constraint users_role_check check (
    (
      (role)::text = any (
        (
          array[
            'admin'::character varying,
            'manager'::character varying,
            'accountant'::character varying,
            'user'::character varying
          ]
        )::text[]
      )
    )
  )
) TABLESPACE pg_default;

create index IF not exists idx_users_company_id on public.users using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_users_email on public.users using btree (email) TABLESPACE pg_default;

create trigger update_users_updated_at BEFORE
update on users for EACH row
execute FUNCTION update_updated_at_column ();

-- ============================================================================
-- PRODUCTS TABLE (Software/License Products)
-- ============================================================================
-- Note: Table may already exist. Use ALTER statements below if needed.
-- ============================================================================

-- Create table only if it doesn't exist
create table IF not exists public.products (
  id serial not null,
  company_id integer not null,
  name character varying(255) not null,
  description text null,
  category character varying(100) null,
  features jsonb null default '[]'::jsonb,
  monthly_price numeric(12, 2) not null default 0.00,
  yearly_price numeric(12, 2) not null default 0.00,
  lifetime_price numeric(12, 2) not null default 0.00,
  is_active boolean not null default true,
  created_at timestamp with time zone null default CURRENT_TIMESTAMP,
  updated_at timestamp with time zone null default CURRENT_TIMESTAMP,
  constraint products_pkey primary key (id),
  constraint products_company_id_name_key unique (company_id, name),
  constraint products_company_id_fkey foreign KEY (company_id) references companies (id) on delete CASCADE
) TABLESPACE pg_default;

-- Add category column if table exists but column doesn't
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'category'
    ) THEN
        ALTER TABLE public.products ADD COLUMN category VARCHAR(100) NULL;
    END IF;
END $$;

create index IF not exists idx_products_company_id on public.products using btree (company_id) TABLESPACE pg_default;

create index IF not exists idx_products_category on public.products using btree (category) TABLESPACE pg_default;

create index IF not exists idx_products_is_active on public.products using btree (is_active) TABLESPACE pg_default;

-- Create trigger only if it doesn't exist
DROP TRIGGER IF EXISTS update_products_updated_at ON public.products;
create trigger update_products_updated_at BEFORE
update on products for EACH row
execute FUNCTION update_updated_at_column ();


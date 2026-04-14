-- ============================================================================
-- OFFICE MANAGEMENT SYSTEM - SEED / TEST DATA
-- Run this AFTER full_schema.sql in Supabase SQL Editor
-- ============================================================================
-- IMPORTANT: Before running this, make sure all tables are EMPTY.
--   If re-seeding, run this first:
--     TRUNCATE companies CASCADE;
--   This will wipe all tables due to foreign key cascades.
-- ============================================================================
-- Test Credentials:
--   admin@techsol.com     / admin123      (Admin)
--   manager@techsol.com   / manager123    (Manager)
--   accountant@techsol.com/ accountant123 (Accountant)
--   user@techsol.com      / user123       (User)
-- ============================================================================

DO $$
DECLARE
  v_company_id INTEGER;
  -- user IDs
  v_admin_id INTEGER;
  v_manager_id INTEGER;
  v_accountant_id INTEGER;
  v_user_id INTEGER;
  -- department IDs
  v_dept_eng INTEGER;
  v_dept_sales INTEGER;
  v_dept_hr INTEGER;
  v_dept_fin INTEGER;
  v_dept_mkt INTEGER;
  v_dept_sup INTEGER;
  -- designation IDs
  v_desig_sse INTEGER;
  v_desig_jd INTEGER;
  v_desig_tl INTEGER;
  v_desig_sm INTEGER;
  v_desig_se INTEGER;
  v_desig_hrm INTEGER;
  v_desig_ca INTEGER;
  v_desig_ml INTEGER;
  v_desig_ss INTEGER;
  -- employee IDs
  v_emp1 INTEGER; v_emp2 INTEGER; v_emp3 INTEGER; v_emp4 INTEGER; v_emp5 INTEGER;
  v_emp6 INTEGER; v_emp7 INTEGER; v_emp8 INTEGER; v_emp9 INTEGER; v_emp10 INTEGER;
  -- customer IDs
  v_cust1 INTEGER; v_cust2 INTEGER; v_cust3 INTEGER; v_cust4 INTEGER;
  v_cust5 INTEGER; v_cust6 INTEGER; v_cust7 INTEGER; v_cust8 INTEGER;
  -- supplier IDs
  v_sup1 INTEGER; v_sup2 INTEGER; v_sup3 INTEGER; v_sup4 INTEGER; v_sup5 INTEGER;
  -- product IDs
  v_prod1 INTEGER; v_prod2 INTEGER; v_prod3 INTEGER; v_prod4 INTEGER; v_prod5 INTEGER;
  -- project IDs
  v_proj1 INTEGER; v_proj2 INTEGER; v_proj3 INTEGER; v_proj4 INTEGER; v_proj5 INTEGER; v_proj6 INTEGER;
  -- hardware IDs
  v_hw1 INTEGER; v_hw2 INTEGER; v_hw3 INTEGER; v_hw4 INTEGER; v_hw5 INTEGER; v_hw6 INTEGER;
  -- hardware product IDs
  v_hp1 INTEGER; v_hp2 INTEGER; v_hp3 INTEGER; v_hp4 INTEGER;
  v_hp5 INTEGER; v_hp6 INTEGER; v_hp7 INTEGER; v_hp8 INTEGER;
  -- expense category IDs
  v_ec1 INTEGER; v_ec2 INTEGER; v_ec3 INTEGER; v_ec4 INTEGER; v_ec5 INTEGER;
  v_ec6 INTEGER; v_ec7 INTEGER; v_ec8 INTEGER; v_ec9 INTEGER; v_ec10 INTEGER;
  -- expense IDs
  v_exp1 INTEGER; v_exp2 INTEGER; v_exp3 INTEGER; v_exp4 INTEGER; v_exp5 INTEGER;
  v_exp6 INTEGER; v_exp7 INTEGER; v_exp8 INTEGER; v_exp9 INTEGER; v_exp10 INTEGER;
  -- invoice IDs
  v_inv1 INTEGER; v_inv2 INTEGER; v_inv3 INTEGER; v_inv4 INTEGER; v_inv5 INTEGER; v_inv6 INTEGER;
  -- sales invoice IDs
  v_si1 INTEGER; v_si2 INTEGER; v_si3 INTEGER; v_si4 INTEGER; v_si5 INTEGER; v_si6 INTEGER;
  -- sale IDs
  v_sale1 INTEGER; v_sale2 INTEGER; v_sale3 INTEGER; v_sale4 INTEGER; v_sale5 INTEGER;
  -- purchase invoice IDs
  v_pi1 INTEGER; v_pi2 INTEGER; v_pi3 INTEGER; v_pi4 INTEGER;
BEGIN

-- ============================================================================
-- 1. COMPANY
-- ============================================================================
INSERT INTO companies (name, email, phone, address, city, country, timezone, currency, fiscal_year_start, status, subscription_plan)
VALUES ('TechSol Solutions', 'info@techsol.com', '+92-321-1234567', '123 Business Avenue, Blue Area', 'Islamabad', 'Pakistan', 'Asia/Karachi', 'PKR', '2026-01-01', 'active', 'premium')
RETURNING id INTO v_company_id;

-- ============================================================================
-- 2. USERS
-- ============================================================================
INSERT INTO users (company_id, email, password, role, is_active)
VALUES (v_company_id, 'admin@techsol.com', '$2b$10$iszj5HCH0EZmNH9iON1Ty.5WcIgwXf5ii/G9JPxdwOBoMDuke6I7y', 'admin', true)
RETURNING id INTO v_admin_id;

INSERT INTO users (company_id, email, password, role, is_active)
VALUES (v_company_id, 'manager@techsol.com', '$2b$10$xr8ROoX46kZJPiznpqV4n.w.Pc58Dp9x147dcWSbeObBitCaUGRJK', 'manager', true)
RETURNING id INTO v_manager_id;

INSERT INTO users (company_id, email, password, role, is_active)
VALUES (v_company_id, 'accountant@techsol.com', '$2b$10$ad4hcuEeEXu4dDgB4ALHwOxDiqN3t65q/J7iuUWmzuuXqixvLzl0u', 'accountant', true)
RETURNING id INTO v_accountant_id;

INSERT INTO users (company_id, email, password, role, is_active)
VALUES (v_company_id, 'user@techsol.com', '$2b$10$ssK9zOdtYt2MCs7OUO9BBeDDXzXP9EnCg3llodCQMh1Ei7ZoFdy1a', 'user', true)
RETURNING id INTO v_user_id;

-- ============================================================================
-- 3. DEPARTMENTS
-- ============================================================================
INSERT INTO departments (company_id, name, code, description, status) VALUES (v_company_id, 'Engineering',     'ENG', 'Software development and engineering team', 'active') RETURNING id INTO v_dept_eng;
INSERT INTO departments (company_id, name, code, description, status) VALUES (v_company_id, 'Sales',           'SAL', 'Sales and business development',            'active') RETURNING id INTO v_dept_sales;
INSERT INTO departments (company_id, name, code, description, status) VALUES (v_company_id, 'Human Resources', 'HR',  'HR and people operations',                  'active') RETURNING id INTO v_dept_hr;
INSERT INTO departments (company_id, name, code, description, status) VALUES (v_company_id, 'Finance',         'FIN', 'Accounting and finance department',         'active') RETURNING id INTO v_dept_fin;
INSERT INTO departments (company_id, name, code, description, status) VALUES (v_company_id, 'Marketing',       'MKT', 'Digital marketing and branding',            'active') RETURNING id INTO v_dept_mkt;
INSERT INTO departments (company_id, name, code, description, status) VALUES (v_company_id, 'Support',         'SUP', 'Customer support and helpdesk',             'active') RETURNING id INTO v_dept_sup;

-- ============================================================================
-- 4. DESIGNATIONS
-- ============================================================================
INSERT INTO designations (company_id, department_id, name, code, level, status) VALUES (v_company_id, v_dept_eng,   'Senior Software Engineer', 'SSE', 'senior',  'active') RETURNING id INTO v_desig_sse;
INSERT INTO designations (company_id, department_id, name, code, level, status) VALUES (v_company_id, v_dept_eng,   'Junior Developer',         'JD',  'junior',  'active') RETURNING id INTO v_desig_jd;
INSERT INTO designations (company_id, department_id, name, code, level, status) VALUES (v_company_id, v_dept_eng,   'Tech Lead',                'TL',  'lead',    'active') RETURNING id INTO v_desig_tl;
INSERT INTO designations (company_id, department_id, name, code, level, status) VALUES (v_company_id, v_dept_sales, 'Sales Manager',            'SM',  'manager', 'active') RETURNING id INTO v_desig_sm;
INSERT INTO designations (company_id, department_id, name, code, level, status) VALUES (v_company_id, v_dept_sales, 'Sales Executive',          'SE',  'junior',  'active') RETURNING id INTO v_desig_se;
INSERT INTO designations (company_id, department_id, name, code, level, status) VALUES (v_company_id, v_dept_hr,    'HR Manager',               'HRM', 'manager', 'active') RETURNING id INTO v_desig_hrm;
INSERT INTO designations (company_id, department_id, name, code, level, status) VALUES (v_company_id, v_dept_fin,   'Chief Accountant',         'CA',  'senior',  'active') RETURNING id INTO v_desig_ca;
INSERT INTO designations (company_id, department_id, name, code, level, status) VALUES (v_company_id, v_dept_mkt,   'Marketing Lead',           'ML',  'lead',    'active') RETURNING id INTO v_desig_ml;
INSERT INTO designations (company_id, department_id, name, code, level, status) VALUES (v_company_id, v_dept_sup,   'Support Specialist',       'SS',  'mid',     'active') RETURNING id INTO v_desig_ss;

-- ============================================================================
-- 5. EMPLOYEES
-- ============================================================================
INSERT INTO employees (company_id, user_id, employee_id, title, first_name, last_name, gender, date_of_birth, phone, email, address, city, country, department_id, designation_id, date_of_joining, base_salary, allowances, deductions, id_type, id_number, status)
VALUES (v_company_id, v_admin_id, 'EMP-001', 'Mr', 'Ahmed', 'Khan', 'male', '1990-05-15', '+92-300-1111111', 'admin@techsol.com', '45 F-8, Islamabad', 'Islamabad', 'Pakistan', v_dept_eng, v_desig_tl, '2023-01-10', 150000, '{"transport": 10000, "medical": 5000}', '{"tax": 5000}', 'cnic', '31101-1234567-1', 'active')
RETURNING id INTO v_emp1;

INSERT INTO employees (company_id, user_id, employee_id, title, first_name, last_name, gender, date_of_birth, phone, email, address, city, country, department_id, designation_id, date_of_joining, base_salary, allowances, deductions, id_type, id_number, status)
VALUES (v_company_id, v_manager_id, 'EMP-002', 'Mr', 'Bilal', 'Hussain', 'male', '1992-08-20', '+92-300-2222222', 'manager@techsol.com', '78 G-9, Islamabad', 'Islamabad', 'Pakistan', v_dept_sales, v_desig_sm, '2023-03-15', 120000, '{"transport": 8000, "medical": 5000}', '{"tax": 4000}', 'cnic', '31101-2345678-2', 'active')
RETURNING id INTO v_emp2;

INSERT INTO employees (company_id, user_id, employee_id, title, first_name, last_name, gender, date_of_birth, phone, email, address, city, country, department_id, designation_id, date_of_joining, base_salary, allowances, deductions, id_type, id_number, status)
VALUES (v_company_id, v_accountant_id, 'EMP-003', 'Mrs', 'Fatima', 'Ali', 'female', '1988-11-10', '+92-300-3333333', 'accountant@techsol.com', '12 I-10, Islamabad', 'Islamabad', 'Pakistan', v_dept_fin, v_desig_ca, '2023-02-01', 100000, '{"transport": 7000, "medical": 5000}', '{"tax": 3500}', 'cnic', '31101-3456789-3', 'active')
RETURNING id INTO v_emp3;

INSERT INTO employees (company_id, user_id, employee_id, title, first_name, last_name, gender, date_of_birth, phone, email, address, city, country, department_id, designation_id, date_of_joining, base_salary, allowances, deductions, id_type, id_number, status)
VALUES (v_company_id, v_user_id, 'EMP-004', 'Ms', 'Sara', 'Malik', 'female', '1995-03-25', '+92-300-4444444', 'user@techsol.com', '34 G-11, Islamabad', 'Islamabad', 'Pakistan', v_dept_eng, v_desig_sse, '2023-06-01', 90000, '{"transport": 6000, "medical": 5000}', '{"tax": 3000}', 'cnic', '31101-4567890-4', 'active')
RETURNING id INTO v_emp4;

INSERT INTO employees (company_id, employee_id, title, first_name, last_name, gender, date_of_birth, phone, email, address, city, country, department_id, designation_id, date_of_joining, base_salary, allowances, deductions, id_type, id_number, status)
VALUES (v_company_id, 'EMP-005', 'Mr', 'Usman', 'Raza', 'male', '1993-07-12', '+92-300-5555555', 'usman@techsol.com', '56 F-10, Islamabad', 'Islamabad', 'Pakistan', v_dept_eng, v_desig_jd, '2024-01-15', 60000, '{"transport": 5000, "medical": 3000}', '{"tax": 2000}', 'cnic', '31101-5678901-5', 'active')
RETURNING id INTO v_emp5;

INSERT INTO employees (company_id, employee_id, title, first_name, last_name, gender, date_of_birth, phone, email, address, city, country, department_id, designation_id, date_of_joining, base_salary, allowances, deductions, id_type, id_number, status)
VALUES (v_company_id, 'EMP-006', 'Mr', 'Hassan', 'Sheikh', 'male', '1991-01-30', '+92-300-6666666', 'hassan@techsol.com', '89 E-11, Islamabad', 'Islamabad', 'Pakistan', v_dept_mkt, v_desig_ml, '2024-02-01', 70000, '{"transport": 5000, "medical": 3000}', '{"tax": 2500}', 'cnic', '31101-6789012-6', 'active')
RETURNING id INTO v_emp6;

INSERT INTO employees (company_id, employee_id, title, first_name, last_name, gender, date_of_birth, phone, email, address, city, country, department_id, designation_id, date_of_joining, base_salary, allowances, deductions, id_type, id_number, status)
VALUES (v_company_id, 'EMP-007', 'Ms', 'Ayesha', 'Noor', 'female', '1996-09-05', '+92-300-7777777', 'ayesha@techsol.com', '23 G-8, Islamabad', 'Islamabad', 'Pakistan', v_dept_sup, v_desig_ss, '2024-03-01', 55000, '{"transport": 4000, "medical": 3000}', '{"tax": 1500}', 'cnic', '31101-7890123-7', 'active')
RETURNING id INTO v_emp7;

INSERT INTO employees (company_id, employee_id, title, first_name, last_name, gender, date_of_birth, phone, email, address, city, country, department_id, designation_id, date_of_joining, base_salary, allowances, deductions, id_type, id_number, status)
VALUES (v_company_id, 'EMP-008', 'Mr', 'Zain', 'Ahmed', 'male', '1994-12-18', '+92-300-8888888', 'zain@techsol.com', '67 I-8, Islamabad', 'Islamabad', 'Pakistan', v_dept_sales, v_desig_se, '2024-04-01', 50000, '{"transport": 4000, "medical": 3000}', '{"tax": 1500}', 'cnic', '31101-8901234-8', 'active')
RETURNING id INTO v_emp8;

INSERT INTO employees (company_id, employee_id, title, first_name, last_name, gender, date_of_birth, phone, email, address, city, country, department_id, designation_id, date_of_joining, base_salary, allowances, deductions, id_type, id_number, status)
VALUES (v_company_id, 'EMP-009', 'Mrs', 'Hina', 'Baig', 'female', '1989-04-22', '+92-300-9999999', 'hina@techsol.com', '90 F-7, Islamabad', 'Islamabad', 'Pakistan', v_dept_hr, v_desig_hrm, '2023-05-01', 110000, '{"transport": 8000, "medical": 5000}', '{"tax": 4000}', 'cnic', '31101-9012345-9', 'active')
RETURNING id INTO v_emp9;

INSERT INTO employees (company_id, employee_id, title, first_name, last_name, gender, date_of_birth, phone, email, address, city, country, department_id, designation_id, date_of_joining, base_salary, allowances, deductions, id_type, id_number, status)
VALUES (v_company_id, 'EMP-010', 'Mr', 'Kamran', 'Iqbal', 'male', '1997-06-08', '+92-301-0000000', 'kamran@techsol.com', '11 G-6, Islamabad', 'Islamabad', 'Pakistan', v_dept_eng, v_desig_jd, '2025-01-10', 55000, '{"transport": 4000, "medical": 3000}', '{"tax": 1500}', 'cnic', '31101-0123456-0', 'active')
RETURNING id INTO v_emp10;

-- ============================================================================
-- 6. ATTENDANCE (last 5 days for first 5 employees)
-- ============================================================================
-- Employee 1
INSERT INTO attendance (company_id, employee_id, date, check_in_time, break_start_time, break_end_time, check_out_time, arrival_status, total_hours, extra_hours, status) VALUES
  (v_company_id, v_emp1, CURRENT_DATE - INTERVAL '4 days', (CURRENT_DATE - INTERVAL '4 days') + TIME '09:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp1, CURRENT_DATE - INTERVAL '3 days', (CURRENT_DATE - INTERVAL '3 days') + TIME '09:15', (CURRENT_DATE - INTERVAL '3 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '18:30', 'late',    8.25, 0.25, 'present'),
  (v_company_id, v_emp1, CURRENT_DATE - INTERVAL '2 days', (CURRENT_DATE - INTERVAL '2 days') + TIME '08:55', (CURRENT_DATE - INTERVAL '2 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '19:00', 'on_time', 9.00, 1.00, 'present'),
  (v_company_id, v_emp1, CURRENT_DATE - INTERVAL '1 day',  (CURRENT_DATE - INTERVAL '1 day')  + TIME '09:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '13:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '14:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp1, CURRENT_DATE, CURRENT_DATE + TIME '09:05', NULL, NULL, NULL, 'on_time', NULL, 0, 'present');
-- Employee 2
INSERT INTO attendance (company_id, employee_id, date, check_in_time, break_start_time, break_end_time, check_out_time, arrival_status, total_hours, extra_hours, status) VALUES
  (v_company_id, v_emp2, CURRENT_DATE - INTERVAL '4 days', (CURRENT_DATE - INTERVAL '4 days') + TIME '09:30', (CURRENT_DATE - INTERVAL '4 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '18:00', 'late',    7.50, 0, 'present'),
  (v_company_id, v_emp2, CURRENT_DATE - INTERVAL '3 days', (CURRENT_DATE - INTERVAL '3 days') + TIME '09:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp2, CURRENT_DATE - INTERVAL '2 days', NULL, NULL, NULL, NULL, NULL, 0, 0, 'absent'),
  (v_company_id, v_emp2, CURRENT_DATE - INTERVAL '1 day',  (CURRENT_DATE - INTERVAL '1 day')  + TIME '09:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '13:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '14:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp2, CURRENT_DATE, CURRENT_DATE + TIME '09:10', NULL, NULL, NULL, 'on_time', NULL, 0, 'present');
-- Employee 3
INSERT INTO attendance (company_id, employee_id, date, check_in_time, break_start_time, break_end_time, check_out_time, arrival_status, total_hours, extra_hours, status) VALUES
  (v_company_id, v_emp3, CURRENT_DATE - INTERVAL '4 days', (CURRENT_DATE - INTERVAL '4 days') + TIME '08:50', (CURRENT_DATE - INTERVAL '4 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '18:00', 'on_time', 8.17, 0, 'present'),
  (v_company_id, v_emp3, CURRENT_DATE - INTERVAL '3 days', (CURRENT_DATE - INTERVAL '3 days') + TIME '09:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp3, CURRENT_DATE - INTERVAL '2 days', (CURRENT_DATE - INTERVAL '2 days') + TIME '09:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp3, CURRENT_DATE - INTERVAL '1 day',  NULL, NULL, NULL, NULL, NULL, 0, 0, 'leave'),
  (v_company_id, v_emp3, CURRENT_DATE, CURRENT_DATE + TIME '09:00', NULL, NULL, NULL, 'on_time', NULL, 0, 'present');
-- Employee 4
INSERT INTO attendance (company_id, employee_id, date, check_in_time, break_start_time, break_end_time, check_out_time, arrival_status, total_hours, extra_hours, status) VALUES
  (v_company_id, v_emp4, CURRENT_DATE - INTERVAL '4 days', (CURRENT_DATE - INTERVAL '4 days') + TIME '09:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp4, CURRENT_DATE - INTERVAL '3 days', (CURRENT_DATE - INTERVAL '3 days') + TIME '09:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '12:30', (CURRENT_DATE - INTERVAL '3 days') + TIME '13:30', (CURRENT_DATE - INTERVAL '3 days') + TIME '13:30', 'on_time', 4.00, 0, 'half_day'),
  (v_company_id, v_emp4, CURRENT_DATE - INTERVAL '2 days', (CURRENT_DATE - INTERVAL '2 days') + TIME '09:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp4, CURRENT_DATE - INTERVAL '1 day',  (CURRENT_DATE - INTERVAL '1 day')  + TIME '09:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '13:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '14:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '20:00', 'on_time', 10.00, 2.00, 'present'),
  (v_company_id, v_emp4, CURRENT_DATE, CURRENT_DATE + TIME '08:45', NULL, NULL, NULL, 'on_time', NULL, 0, 'present');
-- Employee 5
INSERT INTO attendance (company_id, employee_id, date, check_in_time, break_start_time, break_end_time, check_out_time, arrival_status, total_hours, extra_hours, status) VALUES
  (v_company_id, v_emp5, CURRENT_DATE - INTERVAL '4 days', (CURRENT_DATE - INTERVAL '4 days') + TIME '09:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '4 days') + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp5, CURRENT_DATE - INTERVAL '3 days', (CURRENT_DATE - INTERVAL '3 days') + TIME '09:45', (CURRENT_DATE - INTERVAL '3 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '3 days') + TIME '18:00', 'late',    7.25, 0, 'present'),
  (v_company_id, v_emp5, CURRENT_DATE - INTERVAL '2 days', (CURRENT_DATE - INTERVAL '2 days') + TIME '09:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '13:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '14:00', (CURRENT_DATE - INTERVAL '2 days') + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp5, CURRENT_DATE - INTERVAL '1 day',  (CURRENT_DATE - INTERVAL '1 day')  + TIME '09:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '13:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '14:00', (CURRENT_DATE - INTERVAL '1 day')  + TIME '18:00', 'on_time', 8.00, 0, 'present'),
  (v_company_id, v_emp5, CURRENT_DATE, CURRENT_DATE + TIME '09:00', NULL, NULL, NULL, 'on_time', NULL, 0, 'present');

-- ============================================================================
-- 7. CUSTOMERS
-- ============================================================================
INSERT INTO customers (company_id, name, email, phone, address, business_name, customer_type, total_spend, transaction_count, payment_status, customer_since)
VALUES (v_company_id, 'Ali Trading Co.', 'ali@alitrading.pk', '+92-311-1000001', '10 Jinnah Ave, Lahore', 'Ali Trading Company', 'premium', 250000, 5, 'good_standing', NOW() - INTERVAL '1 year') RETURNING id INTO v_cust1;
INSERT INTO customers (company_id, name, email, phone, address, business_name, customer_type, total_spend, transaction_count, payment_status, customer_since)
VALUES (v_company_id, 'Noor Enterprises', 'contact@noorent.pk', '+92-311-2000002', '22 Mall Road, Karachi', 'Noor Enterprises Pvt Ltd', 'vip', 500000, 12, 'good_standing', NOW() - INTERVAL '2 years') RETURNING id INTO v_cust2;
INSERT INTO customers (company_id, name, email, phone, address, business_name, customer_type, total_spend, transaction_count, payment_status, customer_since)
VALUES (v_company_id, 'FastNet Solutions', 'info@fastnet.pk', '+92-311-3000003', '5 Blue Area, Islamabad', 'FastNet Solutions', 'regular', 75000, 3, 'good_standing', NOW() - INTERVAL '6 months') RETURNING id INTO v_cust3;
INSERT INTO customers (company_id, name, email, phone, address, business_name, customer_type, total_spend, transaction_count, payment_status, customer_since)
VALUES (v_company_id, 'Green Valley School', 'admin@greenvalley.edu.pk', '+92-311-4000004', '88 University Road, Peshawar', 'Green Valley Education Trust', 'premium', 180000, 4, 'payment_due', NOW() - INTERVAL '8 months') RETURNING id INTO v_cust4;
INSERT INTO customers (company_id, name, email, phone, address, business_name, customer_type, total_spend, transaction_count, payment_status, customer_since)
VALUES (v_company_id, 'Pak Digital Agency', 'hello@pakdigital.pk', '+92-311-5000005', '44 Clifton, Karachi', 'Pak Digital Agency', 'regular', 45000, 2, 'good_standing', NOW() - INTERVAL '3 months') RETURNING id INTO v_cust5;
INSERT INTO customers (company_id, name, email, phone, address, business_name, customer_type, total_spend, transaction_count, payment_status, customer_since)
VALUES (v_company_id, 'Medina Pharma', 'orders@medinapharma.pk', '+92-311-6000006', '77 GT Road, Rawalpindi', 'Medina Pharmaceutical Co.', 'premium', 320000, 8, 'good_standing', NOW() - INTERVAL '18 months') RETURNING id INTO v_cust6;
INSERT INTO customers (company_id, name, email, phone, address, business_name, customer_type, total_spend, transaction_count, payment_status, customer_since)
VALUES (v_company_id, 'Crown Textiles', 'info@crowntextiles.pk', '+92-311-7000007', '33 Faisalabad Road', 'Crown Textiles Ltd', 'vip', 600000, 15, 'good_standing', NOW() - INTERVAL '3 years') RETURNING id INTO v_cust7;
INSERT INTO customers (company_id, name, email, phone, address, business_name, customer_type, total_spend, transaction_count, payment_status, customer_since)
VALUES (v_company_id, 'Star Logistics', 'ops@starlogistics.pk', '+92-311-8000008', '99 Quaid-e-Azam Industrial', 'Star Logistics Pvt Ltd', 'regular', 90000, 3, 'overdue', NOW() - INTERVAL '4 months') RETURNING id INTO v_cust8;

-- ============================================================================
-- 8. SUPPLIERS
-- ============================================================================
INSERT INTO suppliers (company_id, name, email, phone, address, business_name, supplier_type, total_purchases, transaction_count, payment_status, supplier_since)
VALUES (v_company_id, 'Dell Technologies', 'sales@dell.pk', '+92-51-1234567', 'Dell Office, Islamabad', 'Dell Technologies Pakistan', 'preferred', 450000, 6, 'good_standing', NOW() - INTERVAL '2 years') RETURNING id INTO v_sup1;
INSERT INTO suppliers (company_id, name, email, phone, address, business_name, supplier_type, total_purchases, transaction_count, payment_status, supplier_since)
VALUES (v_company_id, 'Lenovo Pakistan', 'orders@lenovo.pk', '+92-51-2345678', 'Lenovo Center, Lahore', 'Lenovo Pakistan Pvt Ltd', 'preferred', 320000, 4, 'good_standing', NOW() - INTERVAL '1 year') RETURNING id INTO v_sup2;
INSERT INTO suppliers (company_id, name, email, phone, address, business_name, supplier_type, total_purchases, transaction_count, payment_status, supplier_since)
VALUES (v_company_id, 'Office World', 'supply@officeworld.pk', '+92-51-3456789', '15 I-9 Markaz, Islamabad', 'Office World Supplies', 'regular', 85000, 8, 'good_standing', NOW() - INTERVAL '18 months') RETURNING id INTO v_sup3;
INSERT INTO suppliers (company_id, name, email, phone, address, business_name, supplier_type, total_purchases, transaction_count, payment_status, supplier_since)
VALUES (v_company_id, 'CloudHost Pakistan', 'billing@cloudhost.pk', '+92-51-4567890', '3 Software Tech Park, Isb', 'CloudHost Pvt Ltd', 'preferred', 150000, 12, 'good_standing', NOW() - INTERVAL '2 years') RETURNING id INTO v_sup4;
INSERT INTO suppliers (company_id, name, email, phone, address, business_name, supplier_type, total_purchases, transaction_count, payment_status, supplier_since)
VALUES (v_company_id, 'Nayatel ISP', 'corporate@nayatel.com', '+92-51-5678901', 'Nayatel HQ, Islamabad', 'Nayatel Pvt Ltd', 'preferred', 72000, 6, 'good_standing', NOW() - INTERVAL '3 years') RETURNING id INTO v_sup5;

-- ============================================================================
-- 9. VENDORS
-- ============================================================================
INSERT INTO vendors (company_id, name, email, phone, business_name) VALUES
  (v_company_id, 'Express Courier',  'info@expresscourier.pk', '+92-311-9000009', 'Express Courier Services'),
  (v_company_id, 'City Electricals', 'sales@cityelec.pk',      '+92-311-0000010', 'City Electrical Supplies'),
  (v_company_id, 'Clean Pros',       'booking@cleanpros.pk',   '+92-311-0000011', 'Clean Pros Janitorial');

-- ============================================================================
-- 10. PRODUCTS
-- ============================================================================
INSERT INTO products (company_id, name, description, category, features, monthly_price, yearly_price, lifetime_price, is_active)
VALUES (v_company_id, 'OfficeHub CRM', 'Customer Relationship Management System', 'CRM', '["Contact Management","Pipeline Tracking","Email Integration","Reports"]', 5000, 50000, 150000, true) RETURNING id INTO v_prod1;
INSERT INTO products (company_id, name, description, category, features, monthly_price, yearly_price, lifetime_price, is_active)
VALUES (v_company_id, 'OfficeHub HRM', 'Human Resource Management System', 'HRM', '["Employee Directory","Attendance","Payroll","Leave Management"]', 4000, 40000, 120000, true) RETURNING id INTO v_prod2;
INSERT INTO products (company_id, name, description, category, features, monthly_price, yearly_price, lifetime_price, is_active)
VALUES (v_company_id, 'OfficeHub Accounting', 'Complete Accounting Solution', 'Accounting', '["Ledger","Invoicing","Expense Tracking","Tax Reports"]', 6000, 60000, 180000, true) RETURNING id INTO v_prod3;
INSERT INTO products (company_id, name, description, category, features, monthly_price, yearly_price, lifetime_price, is_active)
VALUES (v_company_id, 'OfficeHub POS', 'Point of Sale System', 'POS', '["Billing","Inventory","Barcode Scanner","Receipt Printing"]', 3000, 30000, 90000, true) RETURNING id INTO v_prod4;
INSERT INTO products (company_id, name, description, category, features, monthly_price, yearly_price, lifetime_price, is_active)
VALUES (v_company_id, 'OfficeHub ERP', 'Enterprise Resource Planning Suite', 'ERP', '["All Modules","Custom Reports","API Access","Priority Support"]', 15000, 150000, 450000, true) RETURNING id INTO v_prod5;

-- ============================================================================
-- 11. PROJECTS
-- ============================================================================
INSERT INTO projects (company_id, name, description, category, monthly_price, yearly_price, lifetime_price, features, is_active, status)
VALUES (v_company_id, 'Website Development', 'Custom website design and development', 'Web', 25000, 250000, 500000, '["Responsive Design","SEO","CMS","Hosting"]', true, 'active') RETURNING id INTO v_proj1;
INSERT INTO projects (company_id, name, description, category, monthly_price, yearly_price, lifetime_price, features, is_active, status)
VALUES (v_company_id, 'Mobile App Development', 'iOS and Android app development', 'Mobile', 35000, 350000, 700000, '["Cross-platform","Push Notifications","Analytics"]', true, 'active') RETURNING id INTO v_proj2;
INSERT INTO projects (company_id, name, description, category, monthly_price, yearly_price, lifetime_price, features, is_active, status)
VALUES (v_company_id, 'Cloud Migration', 'Server infrastructure migration to cloud', 'Cloud', 40000, 400000, 800000, '["AWS/Azure","Database Migration","Security Audit"]', true, 'active') RETURNING id INTO v_proj3;
INSERT INTO projects (company_id, name, description, category, monthly_price, yearly_price, lifetime_price, features, is_active, status)
VALUES (v_company_id, 'SEO Package', 'Search engine optimization services', 'Marketing', 15000, 150000, 300000, '["On-page SEO","Backlinks","Monthly Reports"]', true, 'active') RETURNING id INTO v_proj4;
INSERT INTO projects (company_id, name, description, category, monthly_price, yearly_price, lifetime_price, features, is_active, status)
VALUES (v_company_id, 'IT Support Retainer', 'Monthly IT support and maintenance', 'Support', 20000, 200000, 0, '["24/7 Support","Server Monitoring","Security Patches"]', true, 'active') RETURNING id INTO v_proj5;
INSERT INTO projects (company_id, name, description, category, monthly_price, yearly_price, lifetime_price, features, is_active, status)
VALUES (v_company_id, 'Logo Redesign', 'Brand identity and logo redesign project', 'Design', 0, 0, 50000, '["3 Concepts","Unlimited Revisions","Brand Guide"]', true, 'completed') RETURNING id INTO v_proj6;

-- ============================================================================
-- 12. HARDWARE
-- ============================================================================
INSERT INTO hardware (company_id, hardware_name, purchase_price, sale_price, remark, status)
VALUES (v_company_id, 'Dell Latitude 5540', 180000, 210000, '15.6" Laptop, i7, 16GB RAM, 512GB SSD', 'active') RETURNING id INTO v_hw1;
INSERT INTO hardware (company_id, hardware_name, purchase_price, sale_price, remark, status)
VALUES (v_company_id, 'HP LaserJet Pro M404dn', 45000, 55000, 'Mono Laser Printer', 'active') RETURNING id INTO v_hw2;
INSERT INTO hardware (company_id, hardware_name, purchase_price, sale_price, remark, status)
VALUES (v_company_id, 'Logitech MX Master 3S', 12000, 15000, 'Wireless Mouse', 'active') RETURNING id INTO v_hw3;
INSERT INTO hardware (company_id, hardware_name, purchase_price, sale_price, remark, status)
VALUES (v_company_id, 'Samsung 27" Monitor', 35000, 42000, '27" 4K IPS Monitor', 'active') RETURNING id INTO v_hw4;
INSERT INTO hardware (company_id, hardware_name, purchase_price, sale_price, remark, status)
VALUES (v_company_id, 'APC UPS 1500VA', 25000, 30000, 'Uninterruptible Power Supply', 'active') RETURNING id INTO v_hw5;
INSERT INTO hardware (company_id, hardware_name, purchase_price, sale_price, remark, status)
VALUES (v_company_id, 'Cat6 Network Cable (Box)', 8000, 11000, '305m box, Blue', 'active') RETURNING id INTO v_hw6;

-- ============================================================================
-- 13. HARDWARE PRODUCTS
-- ============================================================================
INSERT INTO hardware_products (company_id, name, category, description, cost_price, selling_price, stock_quantity, is_active)
VALUES (v_company_id, 'Dell Latitude 5540 Laptop', 'Laptops', 'Business laptop i7/16GB/512GB', 180000, 210000, 5, true) RETURNING id INTO v_hp1;
INSERT INTO hardware_products (company_id, name, category, description, cost_price, selling_price, stock_quantity, is_active)
VALUES (v_company_id, 'HP LaserJet Printer', 'Printers', 'Mono laser printer', 45000, 55000, 3, true) RETURNING id INTO v_hp2;
INSERT INTO hardware_products (company_id, name, category, description, cost_price, selling_price, stock_quantity, is_active)
VALUES (v_company_id, 'Logitech Wireless Mouse', 'Peripherals', 'MX Master 3S', 12000, 15000, 20, true) RETURNING id INTO v_hp3;
INSERT INTO hardware_products (company_id, name, category, description, cost_price, selling_price, stock_quantity, is_active)
VALUES (v_company_id, 'Samsung 4K Monitor', 'Monitors', '27 inch IPS display', 35000, 42000, 8, true) RETURNING id INTO v_hp4;
INSERT INTO hardware_products (company_id, name, category, description, cost_price, selling_price, stock_quantity, is_active)
VALUES (v_company_id, 'APC UPS 1500VA', 'Power', 'Battery backup for desktops', 25000, 30000, 10, true) RETURNING id INTO v_hp5;
INSERT INTO hardware_products (company_id, name, category, description, cost_price, selling_price, stock_quantity, is_active)
VALUES (v_company_id, 'Cat6 Ethernet Cable (305m)', 'Networking', 'Network cable box', 8000, 11000, 15, true) RETURNING id INTO v_hp6;
INSERT INTO hardware_products (company_id, name, category, description, cost_price, selling_price, stock_quantity, is_active)
VALUES (v_company_id, 'TP-Link 8-Port Gigabit Switch', 'Networking', 'Unmanaged network switch', 5000, 7000, 12, true) RETURNING id INTO v_hp7;
INSERT INTO hardware_products (company_id, name, category, description, cost_price, selling_price, stock_quantity, is_active)
VALUES (v_company_id, 'Wireless Keyboard Combo', 'Peripherals', 'Logitech K380 + Pebble Mouse', 6000, 8500, 18, true) RETURNING id INTO v_hp8;

-- ============================================================================
-- 14. SERVICES
-- ============================================================================
INSERT INTO services (company_id, service_name, category, features, monthly_price, semiannually_price, yearly_price, two_years_price, lifetime_price, status) VALUES
  (v_company_id, 'Shared Hosting',      'Hosting',  '["10GB Storage","Free SSL","5 Email Accounts","cPanel"]',                    1500,  8000,   15000,  28000,  0,     'active'),
  (v_company_id, 'VPS Hosting',         'Hosting',  '["4 vCPU","8GB RAM","100GB SSD","Root Access","99.9% Uptime"]',             5000,  27000,  50000,  90000,  0,     'active'),
  (v_company_id, 'Dedicated Server',    'Hosting',  '["8 Core","32GB RAM","1TB SSD","DDoS Protection","Managed"]',               15000, 80000,  150000, 280000, 0,     'active'),
  (v_company_id, 'Domain Registration', 'Domain',   '["Free WHOIS Privacy",".com/.pk/.net","DNS Management"]',                    150,   800,    1500,   2800,   0,     'active'),
  (v_company_id, 'Email Suite',         'Email',    '["Custom Domain Email","50GB Storage","Calendar","Spam Filter"]',            500,   2700,   5000,   9000,   15000, 'active'),
  (v_company_id, 'SSL Certificate',     'Security', '["256-bit Encryption","Wildcard Support","Trust Seal"]',                     300,   1600,   3000,   5500,   0,     'active'),
  (v_company_id, 'Website Maintenance', 'Support',  '["Monthly Updates","Security Patches","Backup","Priority Support"]',         3000,  16000,  30000,  55000,  0,     'active');

-- ============================================================================
-- 15. EXPENSE CATEGORIES
-- ============================================================================
INSERT INTO expense_categories (company_id, name, description, is_active) VALUES (v_company_id, 'Office Rent',       'Monthly office rent and maintenance',  true) RETURNING id INTO v_ec1;
INSERT INTO expense_categories (company_id, name, description, is_active) VALUES (v_company_id, 'Utilities',         'Electricity, gas, water bills',        true) RETURNING id INTO v_ec2;
INSERT INTO expense_categories (company_id, name, description, is_active) VALUES (v_company_id, 'Internet & Phone',  'Internet, phone and communication',    true) RETURNING id INTO v_ec3;
INSERT INTO expense_categories (company_id, name, description, is_active) VALUES (v_company_id, 'Office Supplies',   'Stationery, printer ink, etc.',        true) RETURNING id INTO v_ec4;
INSERT INTO expense_categories (company_id, name, description, is_active) VALUES (v_company_id, 'Hardware Purchase', 'Computers, peripherals, networking',   true) RETURNING id INTO v_ec5;
INSERT INTO expense_categories (company_id, name, description, is_active) VALUES (v_company_id, 'Software Licenses', 'Software subscriptions and licenses',  true) RETURNING id INTO v_ec6;
INSERT INTO expense_categories (company_id, name, description, is_active) VALUES (v_company_id, 'Travel',            'Business travel and transportation',   true) RETURNING id INTO v_ec7;
INSERT INTO expense_categories (company_id, name, description, is_active) VALUES (v_company_id, 'Salaries',          'Employee payroll expenses',            true) RETURNING id INTO v_ec8;
INSERT INTO expense_categories (company_id, name, description, is_active) VALUES (v_company_id, 'Marketing',         'Advertising and promotional expenses', true) RETURNING id INTO v_ec9;
INSERT INTO expense_categories (company_id, name, description, is_active) VALUES (v_company_id, 'Miscellaneous',     'Other uncategorized expenses',         true) RETURNING id INTO v_ec10;

-- ============================================================================
-- 16. EXPENSES (triggers auto-create ledger entries & suppliers)
-- ============================================================================
INSERT INTO expenses (company_id, title, category_id, amount, payment_method, expense_date, description, remarks, status, payment_status)
VALUES (v_company_id, 'Office Rent - April 2026', v_ec1, 150000, 'bank_transfer', CURRENT_DATE - INTERVAL '5 days', 'Monthly office rent for April', 'Paid to landlord via HBL', 'paid', 'paid') RETURNING id INTO v_exp1;
INSERT INTO expenses (company_id, title, category_id, amount, payment_method, expense_date, description, remarks, status, payment_status)
VALUES (v_company_id, 'IESCO Electricity Bill', v_ec2, 25000, 'bank_transfer', CURRENT_DATE - INTERVAL '8 days', 'Electricity bill for March', 'Account #12345', 'paid', 'paid') RETURNING id INTO v_exp2;
INSERT INTO expenses (company_id, title, category_id, amount, payment_method, expense_date, description, remarks, status, payment_status)
VALUES (v_company_id, 'Nayatel Internet - April', v_ec3, 12000, 'bank_transfer', CURRENT_DATE - INTERVAL '3 days', 'Monthly internet subscription', 'Corporate package', 'paid', 'paid') RETURNING id INTO v_exp3;
INSERT INTO expenses (company_id, title, category_id, amount, payment_method, expense_date, description, remarks, status, payment_status)
VALUES (v_company_id, 'Printer Cartridges', v_ec4, 8000, 'cash', CURRENT_DATE - INTERVAL '2 days', 'HP toner cartridges x4', 'Purchased from Office World', 'paid', 'paid') RETURNING id INTO v_exp4;
INSERT INTO expenses (company_id, title, category_id, amount, payment_method, expense_date, description, remarks, status, payment_status)
VALUES (v_company_id, 'Dell Laptops x2', v_ec5, 360000, 'bank_transfer', CURRENT_DATE - INTERVAL '15 days', '2 Dell Latitude laptops for new hires', 'Dell Technologies invoice', 'paid', 'paid') RETURNING id INTO v_exp5;
INSERT INTO expenses (company_id, title, category_id, amount, payment_method, expense_date, description, remarks, status, payment_status)
VALUES (v_company_id, 'Google Workspace Annual', v_ec6, 48000, 'credit_card', CURRENT_DATE - INTERVAL '30 days', 'Google Workspace Business Standard', '10 user licenses for 1 year', 'paid', 'paid') RETURNING id INTO v_exp6;
INSERT INTO expenses (company_id, title, category_id, amount, payment_method, expense_date, description, remarks, status, payment_status)
VALUES (v_company_id, 'Uber for Business - March', v_ec7, 15000, 'jazzcash', CURRENT_DATE - INTERVAL '10 days', 'Employee transportation March', 'Uber corporate account', 'paid', 'paid') RETURNING id INTO v_exp7;
INSERT INTO expenses (company_id, title, category_id, amount, payment_method, expense_date, description, remarks, status, payment_status)
VALUES (v_company_id, 'Facebook Ads - March', v_ec9, 50000, 'credit_card', CURRENT_DATE - INTERVAL '7 days', 'Social media advertising campaign', 'Lead gen campaign', 'paid', 'paid') RETURNING id INTO v_exp8;
INSERT INTO expenses (company_id, title, category_id, amount, payment_method, expense_date, description, remarks, status, payment_status)
VALUES (v_company_id, 'Office Maintenance', v_ec10, 20000, 'cash', CURRENT_DATE - INTERVAL '12 days', 'AC servicing and plumbing', 'Annual maintenance contract', 'pending', 'pending') RETURNING id INTO v_exp9;
INSERT INTO expenses (company_id, title, category_id, amount, payment_method, expense_date, description, remarks, status, payment_status)
VALUES (v_company_id, 'Server Hosting - Q2', v_ec6, 45000, 'bank_transfer', CURRENT_DATE - INTERVAL '1 day', 'Quarterly cloud hosting charges', 'CloudHost Pakistan invoice', 'partial', 'partial') RETURNING id INTO v_exp10;

-- ============================================================================
-- 17. INVOICES (project-based)
-- ============================================================================
INSERT INTO invoices (company_id, invoice_number, project_id, client_name, total_amount, discount, tax_amount, final_amount, paid_amount, remaining_amount, status, issue_date, due_date, notes)
VALUES (v_company_id, 'INV-2026-0001', v_proj1, 'Ali Trading Co.', 250000, 10000, 0, 240000, 240000, 0, 'paid', CURRENT_DATE - INTERVAL '60 days', CURRENT_DATE - INTERVAL '30 days', 'Website development - full payment') RETURNING id INTO v_inv1;
INSERT INTO invoices (company_id, invoice_number, project_id, client_name, total_amount, discount, tax_amount, final_amount, paid_amount, remaining_amount, status, issue_date, due_date, notes)
VALUES (v_company_id, 'INV-2026-0002', v_proj2, 'Noor Enterprises', 350000, 0, 0, 350000, 200000, 150000, 'partial', CURRENT_DATE - INTERVAL '45 days', CURRENT_DATE - INTERVAL '15 days', 'Mobile app - Phase 1 payment received') RETURNING id INTO v_inv2;
INSERT INTO invoices (company_id, invoice_number, project_id, client_name, total_amount, discount, tax_amount, final_amount, paid_amount, remaining_amount, status, issue_date, due_date, notes)
VALUES (v_company_id, 'INV-2026-0003', v_proj3, 'FastNet Solutions', 400000, 20000, 0, 380000, 0, 380000, 'pending', CURRENT_DATE - INTERVAL '10 days', CURRENT_DATE + INTERVAL '20 days', 'Cloud migration project') RETURNING id INTO v_inv3;
INSERT INTO invoices (company_id, invoice_number, project_id, client_name, total_amount, discount, tax_amount, final_amount, paid_amount, remaining_amount, status, issue_date, due_date, notes)
VALUES (v_company_id, 'INV-2026-0004', v_proj4, 'Pak Digital Agency', 150000, 0, 0, 150000, 150000, 0, 'paid', CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE, 'SEO package - 6 months') RETURNING id INTO v_inv4;
INSERT INTO invoices (company_id, invoice_number, project_id, client_name, total_amount, discount, tax_amount, final_amount, paid_amount, remaining_amount, status, issue_date, due_date, notes)
VALUES (v_company_id, 'INV-2026-0005', v_proj5, 'Green Valley School', 200000, 0, 0, 200000, 100000, 100000, 'partial', CURRENT_DATE - INTERVAL '20 days', CURRENT_DATE + INTERVAL '10 days', 'IT support retainer - Q1 & Q2') RETURNING id INTO v_inv5;
INSERT INTO invoices (company_id, invoice_number, project_id, client_name, total_amount, discount, tax_amount, final_amount, paid_amount, remaining_amount, status, issue_date, due_date, notes)
VALUES (v_company_id, 'INV-2026-0006', v_proj6, 'Crown Textiles', 50000, 0, 0, 50000, 50000, 0, 'paid', CURRENT_DATE - INTERVAL '90 days', CURRENT_DATE - INTERVAL '60 days', 'Logo redesign project') RETURNING id INTO v_inv6;

-- ============================================================================
-- 18. INCOME
-- ============================================================================
INSERT INTO income (company_id, invoice_id, client_name, income_type, amount, payment_method, transaction_id, bank_name, payment_date, status, remarks) VALUES
  (v_company_id, v_inv1, 'Ali Trading Co.',     'project_payment', 240000, 'bank_transfer', 'TXN-HBL-001', 'HBL', CURRENT_DATE - INTERVAL '35 days', 'paid', 'Full payment received'),
  (v_company_id, v_inv2, 'Noor Enterprises',    'project_payment', 200000, 'bank_transfer', 'TXN-MCB-002', 'MCB', CURRENT_DATE - INTERVAL '30 days', 'paid', 'Phase 1 payment'),
  (v_company_id, v_inv4, 'Pak Digital Agency',  'project_payment', 150000, 'cheque',        'CHQ-5567',     'UBL', CURRENT_DATE - INTERVAL '25 days', 'paid', 'Full payment by cheque'),
  (v_company_id, v_inv5, 'Green Valley School', 'project_payment', 100000, 'bank_transfer', 'TXN-ABL-003', 'ABL', CURRENT_DATE - INTERVAL '15 days', 'paid', 'Partial payment - Q1'),
  (v_company_id, v_inv6, 'Crown Textiles',      'project_payment', 50000,  'cash',          NULL,            NULL,  CURRENT_DATE - INTERVAL '85 days', 'paid', 'Cash payment for logo'),
  (v_company_id, NULL,   'Medina Pharma',       'hardware_sale',   210000, 'bank_transfer', 'TXN-HBL-004', 'HBL', CURRENT_DATE - INTERVAL '20 days', 'paid', 'Dell Latitude laptop sale'),
  (v_company_id, NULL,   'Star Logistics',      'hardware_sale',   42000,  'bank_transfer', 'TXN-MCB-005', 'MCB', CURRENT_DATE - INTERVAL '18 days', 'paid', 'Samsung monitor sale'),
  (v_company_id, NULL,   'FastNet Solutions',    'hardware_sale',   7000,   'cash',          NULL,            NULL,  CURRENT_DATE - INTERVAL '5 days',  'paid', 'Network switch sale');

-- ============================================================================
-- 19. SALES INVOICES (triggers auto-create ledger entries)
-- ============================================================================
INSERT INTO sales_invoices (company_id, invoice_number, customer_id, issue_date, due_date, subtotal, discount, tax_amount, total_amount, paid_amount, pending_amount, payment_status, notes, created_by)
VALUES (v_company_id, 'SI-2026-0001', v_cust1, CURRENT_DATE - INTERVAL '40 days', CURRENT_DATE - INTERVAL '10 days', 55000, 5000, 0, 50000, 50000, 0, 'paid', 'OfficeHub CRM yearly license', v_admin_id) RETURNING id INTO v_si1;
INSERT INTO sales_invoices (company_id, invoice_number, customer_id, issue_date, due_date, subtotal, discount, tax_amount, total_amount, paid_amount, pending_amount, payment_status, notes, created_by)
VALUES (v_company_id, 'SI-2026-0002', v_cust2, CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE, 60000, 0, 0, 60000, 60000, 0, 'paid', 'OfficeHub HRM + Accounting bundle', v_admin_id) RETURNING id INTO v_si2;
INSERT INTO sales_invoices (company_id, invoice_number, customer_id, issue_date, due_date, subtotal, discount, tax_amount, total_amount, paid_amount, pending_amount, payment_status, notes, created_by)
VALUES (v_company_id, 'SI-2026-0003', v_cust3, CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE + INTERVAL '15 days', 30000, 0, 0, 30000, 15000, 15000, 'partial', 'POS system 6-month license', v_admin_id) RETURNING id INTO v_si3;
INSERT INTO sales_invoices (company_id, invoice_number, customer_id, issue_date, due_date, subtotal, discount, tax_amount, total_amount, paid_amount, pending_amount, payment_status, notes, created_by)
VALUES (v_company_id, 'SI-2026-0004', v_cust4, CURRENT_DATE - INTERVAL '20 days', CURRENT_DATE + INTERVAL '10 days', 150000, 10000, 0, 140000, 0, 140000, 'partial', 'ERP system annual license', v_admin_id) RETURNING id INTO v_si4;
INSERT INTO sales_invoices (company_id, invoice_number, customer_id, issue_date, due_date, subtotal, discount, tax_amount, total_amount, paid_amount, pending_amount, payment_status, notes, created_by)
VALUES (v_company_id, 'SI-2026-0005', v_cust6, CURRENT_DATE - INTERVAL '25 days', CURRENT_DATE - INTERVAL '5 days', 40000, 0, 0, 40000, 40000, 0, 'paid', 'CRM monthly subscription x8 months', v_admin_id) RETURNING id INTO v_si5;
INSERT INTO sales_invoices (company_id, invoice_number, customer_id, issue_date, due_date, subtotal, discount, tax_amount, total_amount, paid_amount, pending_amount, payment_status, notes, created_by)
VALUES (v_company_id, 'SI-2026-0006', v_cust7, CURRENT_DATE - INTERVAL '10 days', CURRENT_DATE + INTERVAL '20 days', 180000, 0, 0, 180000, 90000, 90000, 'partial', 'Full ERP + HRM annual bundle', v_admin_id) RETURNING id INTO v_si6;

-- ============================================================================
-- 20. SALES INVOICE ITEMS
-- ============================================================================
INSERT INTO sales_invoice_items (invoice_id, item_type, item_id, description, quantity, unit_price, amount) VALUES
  (v_si1, 'product', v_prod1, 'OfficeHub CRM - Yearly License',        1, 50000,  50000),
  (v_si2, 'product', v_prod2, 'OfficeHub HRM - Yearly License',        1, 40000,  40000),
  (v_si2, 'product', v_prod3, 'OfficeHub Accounting - Yearly License', 1, 20000,  20000),
  (v_si3, 'product', v_prod4, 'OfficeHub POS - 6 Month License',       1, 30000,  30000),
  (v_si4, 'product', v_prod5, 'OfficeHub ERP - Annual License',        1, 150000, 150000),
  (v_si5, 'product', v_prod1, 'OfficeHub CRM - Monthly x8',            8, 5000,   40000),
  (v_si6, 'product', v_prod5, 'OfficeHub ERP - Annual License',        1, 150000, 150000),
  (v_si6, 'product', v_prod2, 'OfficeHub HRM - Annual License',        1, 30000,  30000);

-- ============================================================================
-- 21. SALES INVOICE HARDWARE
-- ============================================================================
INSERT INTO sales_invoice_hardware (company_id, invoice_id, hardware_product_id, hardware_name, quantity, unit_price, total_price) VALUES
  (v_company_id, v_si4, v_hp1, 'Dell Latitude 5540 Laptop', 2, 210000, 420000);

-- ============================================================================
-- 22. SALES INVOICE SOFTWARE
-- ============================================================================
INSERT INTO sales_invoice_software (company_id, invoice_id, product_id, product_name, subscription_type, quantity, unit_price, total_price) VALUES
  (v_company_id, v_si1, v_prod1, 'OfficeHub CRM',        'yearly',  1, 50000,  50000),
  (v_company_id, v_si2, v_prod2, 'OfficeHub HRM',        'yearly',  1, 40000,  40000),
  (v_company_id, v_si2, v_prod3, 'OfficeHub Accounting', 'yearly',  1, 20000,  20000),
  (v_company_id, v_si5, v_prod1, 'OfficeHub CRM',        'monthly', 8, 5000,   40000),
  (v_company_id, v_si6, v_prod5, 'OfficeHub ERP',        'yearly',  1, 150000, 150000);

-- ============================================================================
-- 23. PAYMENTS (triggers auto-create ledger entries & update customer stats)
-- ============================================================================
INSERT INTO payments (company_id, customer_id, invoice_id, amount, payment_method, transaction_id, bank_name, payment_date, description, created_by) VALUES
  (v_company_id, v_cust1, v_si1, 50000,  'bank_transfer', 'PAY-HBL-101', 'HBL', CURRENT_DATE - INTERVAL '35 days', 'Full payment for CRM license',            v_admin_id),
  (v_company_id, v_cust2, v_si2, 60000,  'bank_transfer', 'PAY-MCB-102', 'MCB', CURRENT_DATE - INTERVAL '25 days', 'Full payment for HRM + Accounting bundle', v_admin_id),
  (v_company_id, v_cust3, v_si3, 15000,  'jazzcash',      'JC-789456',   NULL,  CURRENT_DATE - INTERVAL '10 days', 'Partial payment for POS license',          v_admin_id),
  (v_company_id, v_cust6, v_si5, 40000,  'cheque',        'CHQ-8899',    'UBL', CURRENT_DATE - INTERVAL '20 days', 'CRM subscription payment',                 v_admin_id),
  (v_company_id, v_cust7, v_si6, 90000,  'bank_transfer', 'PAY-ABL-103', 'ABL', CURRENT_DATE - INTERVAL '5 days',  'Partial payment for ERP + HRM bundle',     v_admin_id);

-- ============================================================================
-- 24. SALES
-- ============================================================================
INSERT INTO sales (company_id, sale_id, customer_id, subscription_type, subtotal, discount, total_amount, payment_status, notes)
VALUES (v_company_id, 'SALE-001', v_cust1, 'yearly',   50000,  5000, 45000,  'paid',    'CRM yearly sale') RETURNING id INTO v_sale1;
INSERT INTO sales (company_id, sale_id, customer_id, subscription_type, subtotal, discount, total_amount, payment_status, notes)
VALUES (v_company_id, 'SALE-002', v_cust2, 'yearly',   90000,  0,    90000,  'paid',    'HRM + Accounting yearly') RETURNING id INTO v_sale2;
INSERT INTO sales (company_id, sale_id, customer_id, subscription_type, subtotal, discount, total_amount, payment_status, notes)
VALUES (v_company_id, 'SALE-003', v_cust3, 'monthly',  5000,   0,    5000,   'paid',    'POS monthly subscription') RETURNING id INTO v_sale3;
INSERT INTO sales (company_id, sale_id, customer_id, subscription_type, subtotal, discount, total_amount, payment_status, notes)
VALUES (v_company_id, 'SALE-004', v_cust5, 'yearly',   60000,  5000, 55000,  'pending', 'Accounting yearly license') RETURNING id INTO v_sale4;
INSERT INTO sales (company_id, sale_id, customer_id, subscription_type, subtotal, discount, total_amount, payment_status, notes)
VALUES (v_company_id, 'SALE-005', v_cust7, 'lifetime', 450000, 0,    450000, 'partial', 'ERP lifetime license') RETURNING id INTO v_sale5;

-- ============================================================================
-- 25. SALE ITEMS
-- ============================================================================
INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_price, total_price) VALUES
  (v_sale1, v_prod1, 'OfficeHub CRM',        1, 50000,  50000),
  (v_sale2, v_prod2, 'OfficeHub HRM',        1, 40000,  40000),
  (v_sale2, v_prod3, 'OfficeHub Accounting', 1, 60000,  60000),
  (v_sale3, v_prod4, 'OfficeHub POS',        1, 3000,   3000),
  (v_sale4, v_prod3, 'OfficeHub Accounting', 1, 60000,  60000),
  (v_sale5, v_prod5, 'OfficeHub ERP',        1, 450000, 450000);

-- ============================================================================
-- 26. SALE HARDWARE ITEMS
-- ============================================================================
INSERT INTO sale_hardware_items (sale_id, hardware_id, hardware_name, quantity, unit_price, total_price) VALUES
  (v_sale1, v_hw1, 'Dell Latitude 5540',    1, 210000, 210000),
  (v_sale2, v_hw4, 'Samsung 27" Monitor',   2, 42000,  84000),
  (v_sale5, v_hw3, 'Logitech MX Master 3S', 5, 15000,  75000);

-- ============================================================================
-- 27. PURCHASE INVOICES
-- ============================================================================
INSERT INTO purchase_invoices (company_id, supplier_id, invoice_number, invoice_date, vendor_name, vendor_email, subtotal, tax_percentage, tax_amount, total_amount, payment_method, payment_status, paid_amount, notes)
VALUES (v_company_id, v_sup1, 'PINV-2026-0001', CURRENT_DATE - INTERVAL '15 days', 'Dell Technologies', 'sales@dell.pk', 360000, 0, 0, 360000, 'bank_transfer', 'paid', 360000, '2x Dell Latitude 5540 laptops') RETURNING id INTO v_pi1;
INSERT INTO purchase_invoices (company_id, supplier_id, invoice_number, invoice_date, vendor_name, vendor_email, subtotal, tax_percentage, tax_amount, total_amount, payment_method, payment_status, paid_amount, notes)
VALUES (v_company_id, v_sup3, 'PINV-2026-0002', CURRENT_DATE - INTERVAL '10 days', 'Office World', 'supply@officeworld.pk', 8000, 0, 0, 8000, 'cash', 'paid', 8000, 'Printer cartridges') RETURNING id INTO v_pi2;
INSERT INTO purchase_invoices (company_id, supplier_id, invoice_number, invoice_date, vendor_name, vendor_email, subtotal, tax_percentage, tax_amount, total_amount, payment_method, payment_status, paid_amount, notes)
VALUES (v_company_id, v_sup4, 'PINV-2026-0003', CURRENT_DATE - INTERVAL '1 day', 'CloudHost Pakistan', 'billing@cloudhost.pk', 45000, 0, 0, 45000, 'bank_transfer', 'partial', 25000, 'Q2 hosting charges') RETURNING id INTO v_pi3;
INSERT INTO purchase_invoices (company_id, supplier_id, invoice_number, invoice_date, vendor_name, vendor_email, subtotal, tax_percentage, tax_amount, total_amount, payment_method, payment_status, paid_amount, notes)
VALUES (v_company_id, v_sup5, 'PINV-2026-0004', CURRENT_DATE - INTERVAL '3 days', 'Nayatel ISP', 'corporate@nayatel.com', 12000, 0, 0, 12000, 'bank_transfer', 'paid', 12000, 'Monthly internet - April') RETURNING id INTO v_pi4;

-- ============================================================================
-- 28. PURCHASE INVOICE ITEMS
-- ============================================================================
INSERT INTO purchase_invoice_items (invoice_id, item_type, item_id, description, quantity, unit_price, amount) VALUES
  (v_pi1, 'hardware', v_hp1, 'Dell Latitude 5540 Laptop',    2, 180000, 360000),
  (v_pi2, 'expense',  NULL,  'HP Toner Cartridges',           4, 2000,   8000),
  (v_pi3, 'service',  NULL,  'Cloud Hosting - Q2 2026',       1, 45000,  45000),
  (v_pi4, 'service',  NULL,  'Nayatel Corporate Internet',    1, 12000,  12000);

-- ============================================================================
-- 29. EXPENSE HARDWARE
-- ============================================================================
INSERT INTO expense_hardware (company_id, expense_id, hardware_product_id, hardware_name, quantity, unit_cost, total_cost) VALUES
  (v_company_id, v_exp5, v_hp1, 'Dell Latitude 5540 Laptop', 2, 180000, 360000);

-- ============================================================================
-- 30. PAYROLL (March 2026)
-- ============================================================================
INSERT INTO payroll (company_id, employee_id, month, year, base_salary, allowances, deductions, overtime_amount, bonus, gross_salary, total_deductions, net_salary, payment_method, payment_date, status, working_days, present_days, absent_days, late_days, overtime_hours, total_hours) VALUES
  (v_company_id, v_emp1,  3, 2026, 150000, '{"transport": 10000, "medical": 5000}', '{"tax": 5000}', 5000, 0,    170000, 5000, 165000, 'bank_transfer', CURRENT_DATE - INTERVAL '7 days', 'paid', 22, 22, 0, 0, 4, 180),
  (v_company_id, v_emp2,  3, 2026, 120000, '{"transport": 8000, "medical": 5000}',  '{"tax": 4000}', 0,    0,    133000, 4000, 129000, 'bank_transfer', CURRENT_DATE - INTERVAL '7 days', 'paid', 22, 20, 2, 1, 0, 160),
  (v_company_id, v_emp3,  3, 2026, 100000, '{"transport": 7000, "medical": 5000}',  '{"tax": 3500}', 0,    0,    112000, 3500, 108500, 'bank_transfer', CURRENT_DATE - INTERVAL '7 days', 'paid', 22, 21, 1, 0, 0, 168),
  (v_company_id, v_emp4,  3, 2026, 90000,  '{"transport": 6000, "medical": 5000}',  '{"tax": 3000}', 7500, 0,    108500, 3000, 105500, 'bank_transfer', CURRENT_DATE - INTERVAL '7 days', 'paid', 22, 22, 0, 0, 6, 182),
  (v_company_id, v_emp5,  3, 2026, 60000,  '{"transport": 5000, "medical": 3000}',  '{"tax": 2000}', 0,    0,    68000,  2000, 66000,  'bank_transfer', CURRENT_DATE - INTERVAL '7 days', 'paid', 22, 21, 0, 2, 0, 168),
  (v_company_id, v_emp6,  3, 2026, 70000,  '{"transport": 5000, "medical": 3000}',  '{"tax": 2500}', 0,    0,    78000,  2500, 75500,  'bank_transfer', CURRENT_DATE - INTERVAL '7 days', 'paid', 22, 22, 0, 0, 0, 176),
  (v_company_id, v_emp7,  3, 2026, 55000,  '{"transport": 4000, "medical": 3000}',  '{"tax": 1500}', 0,    0,    62000,  1500, 60500,  'bank_transfer', CURRENT_DATE - INTERVAL '7 days', 'paid', 22, 21, 1, 0, 0, 168),
  (v_company_id, v_emp8,  3, 2026, 50000,  '{"transport": 4000, "medical": 3000}',  '{"tax": 1500}', 0,    5000, 62000,  1500, 60500,  'bank_transfer', CURRENT_DATE - INTERVAL '7 days', 'paid', 22, 22, 0, 1, 0, 176),
  (v_company_id, v_emp9,  3, 2026, 110000, '{"transport": 8000, "medical": 5000}',  '{"tax": 4000}', 0,    0,    123000, 4000, 119000, 'bank_transfer', CURRENT_DATE - INTERVAL '7 days', 'paid', 22, 22, 0, 0, 0, 176),
  (v_company_id, v_emp10, 3, 2026, 55000,  '{"transport": 4000, "medical": 3000}',  '{"tax": 1500}', 0,    0,    62000,  1500, 60500,  'bank_transfer', CURRENT_DATE - INTERVAL '7 days', 'paid', 22, 20, 1, 1, 0, 160);

-- ============================================================================
-- 31. CUSTOMER INVOICES (subscription-based)
-- ============================================================================
INSERT INTO customer_invoices (company_id, customer_id, invoice_number, status, subtotal, tax_amount, discount_amount, total, amount_paid, amount_due, currency, period_start, period_end, issue_date, due_date, frequency, notes) VALUES
  (v_company_id, v_cust1, 'CINV-0001', 'paid',    5000,  0, 0,    5000,  5000,  0,    'PKR', CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE,                      CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE - INTERVAL '15 days', 'monthly', 'CRM monthly subscription'),
  (v_company_id, v_cust2, 'CINV-0002', 'paid',    10000, 0, 0,    10000, 10000, 0,    'PKR', CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE,                      CURRENT_DATE - INTERVAL '30 days', CURRENT_DATE - INTERVAL '15 days', 'monthly', 'HRM + Accounting monthly'),
  (v_company_id, v_cust3, 'CINV-0003', 'open',    3000,  0, 0,    3000,  0,     3000, 'PKR', CURRENT_DATE,                      CURRENT_DATE + INTERVAL '30 days', CURRENT_DATE,                      CURRENT_DATE + INTERVAL '15 days', 'monthly', 'POS monthly subscription'),
  (v_company_id, v_cust7, 'CINV-0004', 'partial', 15000, 0, 1000, 14000, 7000,  7000, 'PKR', CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE + INTERVAL '15 days', CURRENT_DATE - INTERVAL '15 days', CURRENT_DATE,                      'monthly', 'ERP monthly - partial');

-- ============================================================================
-- 32. CUSTOMER PAYMENTS
-- ============================================================================
INSERT INTO customer_payments (company_id, customer_id, amount, currency, status, description, payment_type, payment_method, transaction_id, payment_date) VALUES
  (v_company_id, v_cust1, 5000,  'PKR', 'paid', 'Monthly CRM subscription',    'subscription', 'bank_transfer', 'CP-TXN-001', CURRENT_DATE - INTERVAL '20 days'),
  (v_company_id, v_cust2, 10000, 'PKR', 'paid', 'Monthly HRM+Accounting sub',  'subscription', 'bank_transfer', 'CP-TXN-002', CURRENT_DATE - INTERVAL '18 days'),
  (v_company_id, v_cust7, 7000,  'PKR', 'paid', 'ERP partial monthly payment', 'subscription', 'jazzcash',      'CP-TXN-003', CURRENT_DATE - INTERVAL '10 days');

-- ============================================================================
-- 33. CUSTOMER PAYMENT METHODS
-- ============================================================================
INSERT INTO customer_payment_methods (company_id, customer_id, type, is_active, is_default, bank_name, account_last_four) VALUES
  (v_company_id, v_cust1, 'bank_account', true, true,  'HBL', '4567'),
  (v_company_id, v_cust2, 'bank_account', true, true,  'MCB', '8901'),
  (v_company_id, v_cust3, 'wallet',       true, true,  NULL,   NULL),
  (v_company_id, v_cust7, 'bank_account', true, true,  'ABL', '2345'),
  (v_company_id, v_cust7, 'bank_account', true, false, 'UBL', '6789');

UPDATE customer_payment_methods SET wallet_type = 'jazzcash', wallet_number = '0311-3000003'
WHERE customer_id = v_cust3 AND type = 'wallet';

-- ============================================================================
-- 34. NOTIFICATIONS
-- ============================================================================
INSERT INTO notifications (company_id, user_id, title, message, type, is_read, related_table, related_id) VALUES
  (v_company_id, v_admin_id,      'New Payment Received',     'Payment of PKR 50,000 received from Ali Trading Co.',         'payment', false, 'payments', 1),
  (v_company_id, v_admin_id,      'Invoice Overdue',          'Invoice SI-2026-0004 for Green Valley School is overdue.',    'warning', false, 'sales_invoices', v_si4),
  (v_company_id, v_admin_id,      'Payroll Processed',        'March 2026 payroll has been processed for all employees.',     'success', true,  'payroll', NULL),
  (v_company_id, v_manager_id,    'New Customer Added',       'FastNet Solutions has been added as a new customer.',           'info',    true,  'customers', v_cust3),
  (v_company_id, v_accountant_id, 'Expense Pending Approval', 'Office Maintenance expense of PKR 20,000 is pending.',        'warning', false, 'expenses', v_exp9),
  (v_company_id, v_admin_id,      'New Employee Joined',      'Kamran Iqbal (EMP-010) has joined the Engineering team.',      'info',    false, 'employees', v_emp10);

-- ============================================================================
-- 35. SETTINGS
-- ============================================================================
INSERT INTO settings (company_id, category, key, value) VALUES
  (v_company_id, 'general',    'employee_id_prefix',  '"EMP"'),
  (v_company_id, 'general',    'employee_id_digits',  '3'),
  (v_company_id, 'invoice',    'sales_prefix',        '"SI"'),
  (v_company_id, 'invoice',    'purchase_prefix',     '"PINV"'),
  (v_company_id, 'invoice',    'default_due_days',    '30'),
  (v_company_id, 'invoice',    'default_footer',      '"Thank you for your business! Payment is due within 30 days."'),
  (v_company_id, 'payroll',    'overtime_rate',        '1.5'),
  (v_company_id, 'payroll',    'work_hours_per_day',  '8'),
  (v_company_id, 'payroll',    'late_deduction',      '500'),
  (v_company_id, 'attendance', 'check_in_start',      '"09:00"'),
  (v_company_id, 'attendance', 'late_threshold_mins', '15');

-- ============================================================================
-- 36. AUDIT LOGS
-- ============================================================================
INSERT INTO audit_logs (company_id, user_id, action, table_name, record_id, new_values) VALUES
  (v_company_id, v_admin_id,      'INSERT', 'employees',      v_emp10, '{"employee_id": "EMP-010", "first_name": "Kamran", "last_name": "Iqbal"}'),
  (v_company_id, v_admin_id,      'INSERT', 'sales_invoices', v_si6,   '{"invoice_number": "SI-2026-0006", "total_amount": 180000}'),
  (v_company_id, v_admin_id,      'UPDATE', 'sales_invoices', v_si3,   '{"payment_status": "partial", "paid_amount": 15000}'),
  (v_company_id, v_accountant_id, 'INSERT', 'expenses',       v_exp1,  '{"title": "Office Rent - April 2026", "amount": 150000}'),
  (v_company_id, v_admin_id,      'INSERT', 'payroll',        NULL,    '{"month": 3, "year": 2026, "status": "paid"}');

RAISE NOTICE 'Seed data inserted successfully! Company ID: %', v_company_id;

END $$;

-- ============================================================================
-- SEED DATA COMPLETE!
-- ============================================================================
-- Login:  admin@techsol.com / admin123
-- All IDs are dynamically resolved - safe to run on any database state.
-- Triggers auto-generated: ledger entries, customer stats, supplier records.
-- ============================================================================

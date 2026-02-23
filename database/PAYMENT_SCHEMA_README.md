# Payment System Database Schema

## Overview
This is a **standalone schema** containing only the tables and functions required for the **Payment IN/OUT** system.

---

## 📁 File Location
**Schema File:** `database/payment_system_schema.sql`

---

## 📊 What's Included

### **Core Tables (9 tables)**

#### 1. **companies** (Required dependency)
- Base table for multi-tenant support
- All other tables reference this via `company_id`

#### 2. **users** (Required dependency)
- User authentication and authorization
- Referenced by `created_by` fields

#### 3. **customers**
- **Purpose:** Store customer information (who pays you)
- **Auto-tracked:** `total_spend`, `transaction_count`, `last_payment_date`
- **Used in:** Payment IN flow

#### 4. **suppliers**
- **Purpose:** Store supplier/vendor information (who you pay)
- **Auto-tracked:** `total_purchases`, `transaction_count`, `last_transaction_date`
- **Used in:** Payment OUT flow

#### 5. **payments**
- **Purpose:** Records money received from customers (PAYMENT IN)
- **Key fields:** `amount`, `payment_method`, `payment_date`, `transaction_id`
- **Links to:** customers, sales_invoices
- **Triggers:** Auto-creates ledger entries and updates customer stats

#### 6. **expenses**
- **Purpose:** Records money paid to suppliers (PAYMENT OUT)
- **Key fields:** `amount`, `payment_method`, `expense_date`, `status`
- **Status flow:** pending → partial → paid
- **Links to:** suppliers (via ledger), expense_categories
- **Triggers:** Auto-creates supplier ledger entries

#### 7. **sales_invoices**
- **Purpose:** Customer invoices (income)
- **Auto-generated:** Invoice numbers (INV-2026-0001 format)
- **Payment tracking:** `total_amount`, `paid_amount`, `pending_amount`
- **Status:** unpaid, partial, paid

#### 8. **purchase_invoices**
- **Purpose:** Supplier invoices (expenses)
- **Auto-generated:** Invoice numbers (PINV-2026-0001 format)
- **Links to:** suppliers

#### 9. **ledger_entries**
- **Purpose:** Universal accounting ledger
- **Tracks:** All financial transactions (both customer and supplier)
- **Key fields:**
  - `entity_type` (customer/supplier)
  - `reference_type` (payment/expense/sale)
  - `debit` (money owed)
  - `credit` (money paid)

---

### **Supporting Tables (4 tables)**

#### 10. **sales_invoice_items**
- Line items for sales invoices
- Supports: products, services, hardware

#### 11. **purchase_invoice_items**
- Line items for purchase invoices
- Supports: products, services, hardware, expenses

#### 12. **expense_categories**
- Categorize expenses (e.g., Utilities, Rent, Salaries)

---

## 🔄 Auto-Generated Functions

### **Trigger Functions (5 functions)**

1. **`update_updated_at_column()`**
   - Auto-updates `updated_at` timestamp on row changes

2. **`create_ledger_entry_on_payment()`**
   - Triggers on payment INSERT
   - Creates customer ledger entry (CREDIT)
   - Records payment in accounting system

3. **`create_customer_ledger_on_payment()`**
   - Triggers on payment INSERT
   - Updates customer statistics (total_spend, transaction_count)

4. **`create_ledger_entry_on_sale()`**
   - Triggers on sales_invoices INSERT
   - Creates customer ledger entry (DEBIT for invoice amount)

5. **`create_supplier_ledger_on_expense()`**
   - Triggers on expense INSERT
   - Finds or creates supplier
   - Creates supplier ledger entry (DEBIT)

### **Helper Functions (2 functions)**

1. **`generate_sales_invoice_number(company_id)`**
   - Returns: `INV-2026-0001` format
   - Auto-increments per year

2. **`generate_purchase_invoice_number(company_id)`**
   - Returns: `PINV-2026-0001` format
   - Auto-increments per year

---

## 🗂️ Database Indexes

All critical indexes are included:
- Company lookups: `idx_*_company_id`
- Date sorting: `idx_*_date` (DESC for newest first)
- Customer/Supplier lookups: `idx_*_customer_id`, `idx_*_supplier_id`
- Payment status: `idx_*_status`
- Ledger queries: `idx_ledger_entity`, `idx_ledger_reference`

---

## 📋 Payment Methods Supported

Both `payments` and `expenses` tables support:
- `cash`
- `bank_transfer`
- `cheque`
- `jazzcash`
- `easypaisa`
- `credit_card`
- `debit_card`

---

## 🔐 Foreign Key Relationships

```
companies (1) → (many) customers
companies (1) → (many) suppliers
companies (1) → (many) payments
companies (1) → (many) expenses
companies (1) → (many) ledger_entries
companies (1) → (many) sales_invoices
companies (1) → (many) purchase_invoices

customers (1) → (many) payments
customers (1) → (many) sales_invoices

suppliers (1) → (many) purchase_invoices

sales_invoices (1) → (many) sales_invoice_items
sales_invoices (1) → (many) payments

purchase_invoices (1) → (many) purchase_invoice_items

users (1) → (many) payments (created_by)
users (1) → (many) expenses (created_by)
users (1) → (many) sales_invoices (created_by)
```

---

## 🚀 How to Use This Schema

### **Option 1: Fresh Installation**
```sql
-- Run the entire schema file
psql -U username -d database_name -f payment_system_schema.sql
```

### **Option 2: Existing Database**
```sql
-- The schema uses IF NOT EXISTS, so it's safe to run
-- It will only create missing tables/functions
psql -U username -d database_name -f payment_system_schema.sql
```

### **Option 3: Selective Import**
Open `payment_system_schema.sql` and copy only the sections you need:
- Section 1: Helper functions
- Section 2: Core tables (companies, users)
- Section 3: Customer/Supplier tables
- Section 4: Invoice tables
- Section 5: Payment tables
- Section 6: Ledger table
- Section 7-8: Trigger functions and triggers
- Section 9: Invoice number generators

---

## ✅ What You Get

After running this schema:

1. ✅ All tables for payment in/out system
2. ✅ Auto-generated invoice numbers
3. ✅ Automatic ledger entry creation
4. ✅ Customer/Supplier statistics tracking
5. ✅ Payment status tracking (pending/partial/paid)
6. ✅ Complete accounting ledger
7. ✅ All necessary indexes for performance
8. ✅ Foreign key constraints for data integrity

---

## 📊 Data Flow Summary

### **Payment IN (Customer → You)**
```
Payment Form
    ↓
INSERT INTO payments
    ↓ (trigger)
INSERT INTO ledger_entries (customer CREDIT)
    ↓ (trigger)
UPDATE customers (stats)
    ↓
Auto-create sales_invoices (if not linked)
```

### **Payment OUT (You → Supplier)**
```
Expense Form
    ↓
INSERT INTO expenses (status: pending)
    ↓ (trigger)
Find/Create supplier
    ↓ (trigger)
INSERT INTO ledger_entries (supplier DEBIT)
    ↓
Payment recorded via API
    ↓
INSERT INTO ledger_entries (supplier CREDIT for payment)
    ↓
UPDATE expenses (status: paid)
```

---

## 🔧 Maintenance

### **Add New Payment Method**
No schema change needed - payment_method is VARCHAR(50)

### **Add New Expense Category**
```sql
INSERT INTO expense_categories (company_id, name, description)
VALUES (1, 'New Category', 'Description');
```

### **View All Transactions**
```sql
SELECT * FROM ledger_entries
WHERE company_id = 1
ORDER BY entry_date DESC;
```

### **Check Customer Balance**
```sql
SELECT
    c.name,
    SUM(COALESCE(l.debit, 0)) as total_invoiced,
    SUM(COALESCE(l.credit, 0)) as total_paid,
    SUM(COALESCE(l.debit, 0)) - SUM(COALESCE(l.credit, 0)) as outstanding
FROM customers c
LEFT JOIN ledger_entries l ON l.entity_id = c.id AND l.entity_type = 'customer'
WHERE c.company_id = 1
GROUP BY c.id, c.name;
```

---

## 🎯 Key Differences from Full Schema

**This schema ONLY includes:**
- Payment-related tables
- Customer/Supplier management
- Invoice generation
- Ledger accounting
- Essential dependencies (companies, users)

**Not included:**
- Employee/HR tables
- Attendance tracking
- Payroll
- Products/Services catalog
- Sales orders
- Hardware inventory
- Notifications
- Audit logs

---

## 📞 Support

If you need to:
- Add more features → Extend this schema
- Integrate with existing system → Run this on existing DB (safe with IF NOT EXISTS)
- Customize → Modify sections as needed

---

## ⚠️ Important Notes

1. **Foreign Keys:** Some tables reference `employee_id` in expenses table - this is optional and can be set to NULL if you don't have employees table

2. **Triggers:** All triggers are included and will execute automatically on INSERT/UPDATE

3. **Invoice Numbers:** Generated functions use year-based numbering (resets each year)

4. **Ledger Logic:**
   - Customer CREDIT = money received from customer
   - Supplier CREDIT = money paid to supplier
   - Customer DEBIT = invoice amount (what they owe)
   - Supplier DEBIT = expense amount (what you owe)

---

**Schema Version:** 1.0
**Last Updated:** 2026-02-02
**Compatible with:** PostgreSQL 12+

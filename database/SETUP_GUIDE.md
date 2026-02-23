# Payment System Setup Guide

## ✅ FIXED: The schema is now safe to run!

The `payment_system_schema.sql` file has been updated to handle existing databases properly.

---

## 🚀 Quick Start

### **Step 1: Run the Payment Schema**

```bash
psql -U your_username -d your_database -f database/payment_system_schema.sql
```

**This is now SAFE to run even if you already have tables from `projectschema.sql`!**

---

## 📋 What Was Fixed

### **Previous Error:**
```
ERROR: 42710: trigger "update_companies_updated_at" for relation "companies" already exists
```

### **Why It Happened:**
- Your database already had tables from `projectschema.sql`
- The triggers already existed
- Old version used `CREATE TRIGGER` which failed on existing triggers

### **How It Was Fixed:**
All trigger creation statements now use:
```sql
DROP TRIGGER IF EXISTS trigger_name ON table_name;
CREATE TRIGGER trigger_name ...
```

This ensures:
- ✅ Existing triggers are replaced (not duplicated)
- ✅ New triggers are created if missing
- ✅ No errors occur
- ✅ Safe to run multiple times

---

## 🗂️ Database Setup Scenarios

### **Scenario 1: Fresh Database (No Existing Tables)**

```bash
# Just run the payment schema - it creates everything needed
psql -U username -d database_name -f database/payment_system_schema.sql
```

**Result:**
- Creates all 13 tables
- Creates all 7 functions
- Creates all triggers
- Ready to use!

---

### **Scenario 2: Existing Database (Has projectschema.sql Tables)**

```bash
# Run the payment schema - it will skip existing tables and update triggers
psql -U username -d database_name -f database/payment_system_schema.sql
```

**Result:**
- Skips existing tables (using `IF NOT EXISTS`)
- Creates any missing tables
- Updates all triggers to latest version
- Adds any missing indexes
- Safe - no data loss!

---

### **Scenario 3: Want ONLY Payment Tables (Minimal Setup)**

If you only want payment-related tables without dependencies like companies/users:

**Create a minimal schema:**
```sql
-- 1. Create basic dependencies
CREATE TABLE companies (id SERIAL PRIMARY KEY, name VARCHAR(255));
CREATE TABLE users (id SERIAL PRIMARY KEY, company_id INTEGER);

-- 2. Run sections 3-9 from payment_system_schema.sql
-- (Customers, Suppliers, Invoices, Payments, Ledger)
```

---

## 🔍 Verify Installation

After running the schema, verify it worked:

```sql
-- Check if tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN (
  'customers', 'suppliers', 'payments', 'expenses',
  'sales_invoices', 'purchase_invoices', 'ledger_entries'
)
ORDER BY table_name;
```

**Expected Output:** 7 tables listed

```sql
-- Check if triggers exist
SELECT trigger_name, event_object_table
FROM information_schema.triggers
WHERE trigger_name LIKE '%payment%'
   OR trigger_name LIKE '%ledger%';
```

**Expected Output:** 4 payment-related triggers

```sql
-- Check if functions exist
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name LIKE '%payment%'
   OR routine_name LIKE '%invoice%'
   OR routine_name LIKE '%ledger%';
```

**Expected Output:** 7 functions

---

## 🧪 Test the Setup

### **Test 1: Create a Customer**
```sql
INSERT INTO customers (company_id, name, email, phone)
VALUES (1, 'Test Customer', 'test@example.com', '1234567890');
```

### **Test 2: Record a Payment IN**
```sql
INSERT INTO payments (
  company_id, customer_id, amount, payment_method, payment_date
) VALUES (
  1, 1, 1000.00, 'cash', CURRENT_DATE
);
```

**Check Result:**
```sql
-- Should auto-create ledger entry
SELECT * FROM ledger_entries WHERE reference_type = 'payment';

-- Should update customer stats
SELECT name, total_spend, transaction_count FROM customers WHERE id = 1;
```

### **Test 3: Create an Expense**
```sql
INSERT INTO expenses (
  company_id, title, amount, expense_date, status
) VALUES (
  1, 'Office Rent', 5000.00, CURRENT_DATE, 'pending'
);
```

**Check Result:**
```sql
-- Should auto-create supplier
SELECT * FROM suppliers WHERE name = 'Office Rent';

-- Should auto-create ledger entry
SELECT * FROM ledger_entries WHERE reference_type = 'expense';
```

---

## ⚠️ Common Issues & Solutions

### **Issue 1: "relation 'companies' does not exist"**

**Solution:** You need the companies table. Either:
- Run the full `projectschema.sql` first, OR
- Create a minimal companies table:
  ```sql
  CREATE TABLE IF NOT EXISTS companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  -- Insert a test company
  INSERT INTO companies (name, email) VALUES ('Test Company', 'test@company.com');
  ```

---

### **Issue 2: "function update_updated_at_column() does not exist"**

**Solution:** The function is created in Section 1 of payment_system_schema.sql. Make sure you run the ENTIRE file, not just parts of it.

---

### **Issue 3: "permission denied for table..."**

**Solution:** Your database user needs proper permissions:
```sql
-- Grant permissions (run as superuser)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO your_username;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO your_username;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO your_username;
```

---

### **Issue 4: Triggers not firing**

**Solution:** Re-run the schema to recreate triggers:
```bash
psql -U username -d database_name -f database/payment_system_schema.sql
```

The `DROP TRIGGER IF EXISTS` ensures triggers are recreated.

---

## 🔄 Updating the Schema

If you make changes to the payment system schema:

```bash
# Safe to re-run - won't duplicate data
psql -U username -d database_name -f database/payment_system_schema.sql
```

**What happens:**
- ✅ Existing tables: Skipped (data preserved)
- ✅ Functions: Replaced with new version
- ✅ Triggers: Recreated with latest logic
- ✅ Indexes: Created if missing

---

## 📊 Table Dependencies

```
companies (base)
   ↓
   ├── users
   ├── customers → payments → sales_invoices
   ├── suppliers → purchase_invoices
   ├── expenses → ledger_entries
   └── ledger_entries (tracks all transactions)
```

**Minimum Required:**
- `companies` (1 row minimum)
- `users` (optional, for created_by tracking)

---

## 🎯 Next Steps

After successful installation:

1. ✅ **Create test company:** Insert into `companies` table
2. ✅ **Create test customer:** Insert into `customers` table
3. ✅ **Test payment IN:** Create a payment record
4. ✅ **Test payment OUT:** Create an expense record
5. ✅ **Verify ledger:** Check `ledger_entries` table
6. ✅ **Integrate with API:** Use with your backend routes

---

## 📞 Support

**File Locations:**
- Schema: `database/payment_system_schema.sql`
- Documentation: `database/PAYMENT_SCHEMA_README.md`
- This guide: `database/SETUP_GUIDE.md`

**Related API Routes:**
- Payment IN: `app/api/payments/route.js`
- Payment OUT: `app/api/expenses/pay/route.js`
- Expense Balance: `app/api/expenses/balance/route.js`

---

## ✨ You're All Set!

The payment system schema is now ready to use. Run the SQL file and start processing payments! 🎉

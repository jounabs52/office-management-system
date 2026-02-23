-- ============================================================================
-- HARDWARE MANAGEMENT SCHEMA
-- Office Management System - Hardware Module
-- ============================================================================
-- This schema contains the hardware table for managing hardware products
-- ============================================================================

-- ============================================================================
-- HARDWARE TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.hardware (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  hardware_name VARCHAR(255) NOT NULL,
  purchase_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  sale_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  remark TEXT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT hardware_company_name_unique UNIQUE (company_id, hardware_name)
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_hardware_company_id ON public.hardware(company_id);
CREATE INDEX IF NOT EXISTS idx_hardware_status ON public.hardware(status);
CREATE INDEX IF NOT EXISTS idx_hardware_created_at ON public.hardware(created_at DESC);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger to automatically update updated_at timestamp
DROP TRIGGER IF EXISTS update_hardware_updated_at ON public.hardware;
CREATE TRIGGER update_hardware_updated_at
  BEFORE UPDATE ON public.hardware
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) - DISABLED
-- ============================================================================
-- Note: RLS is disabled for this table. Security is handled at the application level
-- through the API routes which verify user authentication and company_id.

-- Disable RLS (if it was previously enabled)
ALTER TABLE public.hardware DISABLE ROW LEVEL SECURITY;

-- Drop any existing policies
DROP POLICY IF EXISTS hardware_company_isolation ON public.hardware;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE public.hardware IS 'Hardware products with purchase and sale prices';
COMMENT ON COLUMN public.hardware.id IS 'Primary key';
COMMENT ON COLUMN public.hardware.company_id IS 'Reference to company (multi-tenant isolation)';
COMMENT ON COLUMN public.hardware.hardware_name IS 'Name of the hardware product';
COMMENT ON COLUMN public.hardware.purchase_price IS 'Purchase/cost price of the hardware';
COMMENT ON COLUMN public.hardware.sale_price IS 'Selling price of the hardware';
COMMENT ON COLUMN public.hardware.remark IS 'Additional notes or remarks about the hardware';
COMMENT ON COLUMN public.hardware.status IS 'Status of the hardware (active/inactive)';
COMMENT ON COLUMN public.hardware.created_at IS 'Timestamp when record was created';
COMMENT ON COLUMN public.hardware.updated_at IS 'Timestamp when record was last updated';

-- ============================================================================
-- END OF HARDWARE SCHEMA
-- ============================================================================

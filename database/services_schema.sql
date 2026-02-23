-- ============================================================================
-- SERVICES MANAGEMENT SCHEMA
-- Office Management System - Services Module
-- ============================================================================
-- This schema contains the services table for managing service offerings
-- ============================================================================

-- ============================================================================
-- SERVICES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.services (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  service_name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NULL,
  features JSONB NULL DEFAULT '[]'::jsonb,
  monthly_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  semiannually_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  yearly_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  two_years_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  lifetime_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  custom_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  custom_duration VARCHAR(100) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT services_company_name_unique UNIQUE (company_id, service_name)
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_services_company_id ON public.services(company_id);
CREATE INDEX IF NOT EXISTS idx_services_status ON public.services(status);
CREATE INDEX IF NOT EXISTS idx_services_category ON public.services(category);
CREATE INDEX IF NOT EXISTS idx_services_created_at ON public.services(created_at DESC);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger to automatically update updated_at timestamp
DROP TRIGGER IF EXISTS update_services_updated_at ON public.services;
CREATE TRIGGER update_services_updated_at
  BEFORE UPDATE ON public.services
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) - DISABLED
-- ============================================================================
-- Note: RLS is disabled for this table. Security is handled at the application level
-- through the API routes which verify user authentication and company_id.

-- Disable RLS (if it was previously enabled)
ALTER TABLE public.services DISABLE ROW LEVEL SECURITY;

-- Drop any existing policies
DROP POLICY IF EXISTS services_company_isolation ON public.services;

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE public.services IS 'Services offered by the company with pricing tiers';
COMMENT ON COLUMN public.services.id IS 'Primary key';
COMMENT ON COLUMN public.services.company_id IS 'Reference to company (multi-tenant isolation)';
COMMENT ON COLUMN public.services.service_name IS 'Name of the service';
COMMENT ON COLUMN public.services.category IS 'Category of the service';
COMMENT ON COLUMN public.services.features IS 'Array of features included in the service';
COMMENT ON COLUMN public.services.monthly_price IS 'Monthly subscription price';
COMMENT ON COLUMN public.services.semiannually_price IS 'Semi-annually (6 months) subscription price';
COMMENT ON COLUMN public.services.yearly_price IS 'Yearly (12 months) subscription price';
COMMENT ON COLUMN public.services.two_years_price IS 'Two years subscription price';
COMMENT ON COLUMN public.services.lifetime_price IS 'One-time lifetime purchase price';
COMMENT ON COLUMN public.services.custom_price IS 'Custom duration subscription price';
COMMENT ON COLUMN public.services.custom_duration IS 'Custom pricing duration description';
COMMENT ON COLUMN public.services.status IS 'Status of the service (active/inactive)';
COMMENT ON COLUMN public.services.created_at IS 'Timestamp when record was created';
COMMENT ON COLUMN public.services.updated_at IS 'Timestamp when record was last updated';

-- ============================================================================
-- END OF SERVICES SCHEMA
-- ============================================================================

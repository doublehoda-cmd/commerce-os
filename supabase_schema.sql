-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- 1. TENANTS (Merchants)
-- ==========================================
CREATE TABLE public.tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    subdomain VARCHAR(255) UNIQUE NOT NULL, -- e.g., 'merchantxyz'
    custom_domain VARCHAR(255) UNIQUE,      -- e.g., 'shop.merchantxyz.com'
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast edge lookups based on host headers
CREATE INDEX idx_tenants_domains ON public.tenants (subdomain, custom_domain);

-- ==========================================
-- 2. PROFILES & ROLES (Auth)
-- ==========================================
CREATE TYPE user_role AS ENUM ('platform_admin', 'merchant_owner', 'merchant_staff', 'customer', 'driver');

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE, -- NULL for platform admins/marketplace customers
    role user_role NOT NULL DEFAULT 'customer',
    full_name VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 3. PRODUCT CATALOG (Shared)
-- ==========================================
CREATE TABLE public.catalog_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    specs_json JSONB DEFAULT '{}'::jsonb, -- Reusable specifications
    base_images TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==========================================
-- 4. TENANT PRODUCTS & PRICING ENGINE
-- ==========================================
CREATE TYPE pricing_model AS ENUM ('FIXED', 'WEIGHT', 'AREA');

CREATE TABLE public.tenant_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    catalog_product_id UUID REFERENCES public.catalog_products(id) ON DELETE SET NULL, -- Optional link to master catalog
    
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    
    -- Pricing Engine Requirements
    pricing_type pricing_model NOT NULL DEFAULT 'FIXED',
    base_price DECIMAL(12, 2) NOT NULL, -- Represents fixed price, or price per gram, or price per cm2
    pricing_metadata JSONB DEFAULT '{}'::jsonb, -- E.g., {"min_weight_g": 100, "max_width_cm": 50}
    
    is_published BOOLEAN DEFAULT false,
    images TEXT[] DEFAULT '{}', -- Cloudinary URLs
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(tenant_id, slug)
);

-- ==========================================
-- 5. ROW LEVEL SECURITY (RLS) CORE
-- ==========================================
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_products ENABLE ROW LEVEL SECURITY;

-- Helper function to extract current user's tenant_id securely from JWT claims
CREATE OR REPLACE FUNCTION public.get_auth_tenant_id()
RETURNS UUID AS $$
  SELECT (NULLIF(current_setting('request.jwt.claims', true)::json->>'tenant_id', ''))::UUID;
$$ LANGUAGE SQL STABLE;

-- RLS Policy: Merchant Staff can only read/write their own tenant's products
CREATE POLICY "Tenant isolation for products" ON public.tenant_products
    AS PERMISSIVE FOR ALL
    TO authenticated
    USING (tenant_id = public.get_auth_tenant_id())
    WITH CHECK (tenant_id = public.get_auth_tenant_id());

-- RLS Policy: Anyone can read published products
CREATE POLICY "Public can view published products" ON public.tenant_products
    FOR SELECT
    USING (is_published = true);
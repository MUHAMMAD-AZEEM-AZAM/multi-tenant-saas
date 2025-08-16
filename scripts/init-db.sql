-- Multi-Tenant SaaS Database Initialization Script
-- This script sets up the initial database configuration

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enable Row Level Security globally
ALTER DATABASE multi_tenant_saas SET row_security = on;

-- Create custom types for better type safety
DO $$
BEGIN
    -- Tenant status enum
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tenant_status') THEN
        CREATE TYPE tenant_status AS ENUM ('active', 'suspended', 'deleted');
    END IF;
    
    -- User status enum
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_status') THEN
        CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended');
    END IF;
    
    -- Subscription status enum
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'subscription_status') THEN
        CREATE TYPE subscription_status AS ENUM ('active', 'past_due', 'canceled', 'incomplete', 'trialing');
    END IF;
END $$;

-- Create a function to set tenant context for RLS
CREATE OR REPLACE FUNCTION set_tenant_id(tenant_uuid UUID)
RETURNS VOID AS $$
BEGIN
    PERFORM set_config('app.tenant_id', tenant_uuid::text, true);
END;
$$ LANGUAGE plpgsql;

-- Create a function to get current tenant context
CREATE OR REPLACE FUNCTION get_current_tenant_id()
RETURNS UUID AS $$
BEGIN
    RETURN COALESCE(current_setting('app.tenant_id', true), '00000000-0000-0000-0000-000000000000')::UUID;
END;
$$ LANGUAGE plpgsql;

-- Create indexes template function for tenant-scoped tables
CREATE OR REPLACE FUNCTION create_tenant_indexes(table_name TEXT)
RETURNS VOID AS $$
BEGIN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_' || table_name || '_tenant_id ON ' || table_name || '(tenant_id)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_' || table_name || '_created_at ON ' || table_name || '(created_at)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_' || table_name || '_updated_at ON ' || table_name || '(updated_at)';
END;
$$ LANGUAGE plpgsql;

-- Log successful initialization
INSERT INTO pg_stat_statements_info (dealloc) VALUES (0) ON CONFLICT DO NOTHING;

-- Print success message
DO $$
BEGIN
    RAISE NOTICE 'Multi-Tenant SaaS database initialized successfully!';
    RAISE NOTICE 'Extensions enabled: uuid-ossp, pgcrypto';
    RAISE NOTICE 'Custom types created: tenant_status, user_status, subscription_status';
    RAISE NOTICE 'Utility functions created: set_tenant_id, get_current_tenant_id';
END $$;

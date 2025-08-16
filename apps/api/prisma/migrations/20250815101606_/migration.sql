-- DropIndex
DROP INDEX "public"."idx_api_keys_tenant_id";

-- DropIndex
DROP INDEX "public"."idx_api_keys_user_id";

-- DropIndex
DROP INDEX "public"."idx_audit_logs_action";

-- DropIndex
DROP INDEX "public"."idx_audit_logs_created_at";

-- DropIndex
DROP INDEX "public"."idx_audit_logs_tenant_id";

-- DropIndex
DROP INDEX "public"."idx_files_tenant_id";

-- DropIndex
DROP INDEX "public"."idx_memberships_tenant_id";

-- DropIndex
DROP INDEX "public"."idx_memberships_user_id";

-- DropIndex
DROP INDEX "public"."idx_subscriptions_tenant_id";

-- DropIndex
DROP INDEX "public"."idx_tenants_created_at";

-- DropIndex
DROP INDEX "public"."idx_tenants_status";

-- DropIndex
DROP INDEX "public"."idx_users_created_at";

-- DropIndex
DROP INDEX "public"."idx_users_status";

-- DropIndex
DROP INDEX "public"."idx_webhook_deliveries_created_at";

-- DropIndex
DROP INDEX "public"."idx_webhook_deliveries_status";

-- AlterTable
ALTER TABLE "public"."_TenantUsers" ADD CONSTRAINT "_TenantUsers_AB_pkey" PRIMARY KEY ("A", "B");

-- DropIndex
DROP INDEX "public"."_TenantUsers_AB_unique";

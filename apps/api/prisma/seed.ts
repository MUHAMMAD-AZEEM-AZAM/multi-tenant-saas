import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

/**
 * Seed the database with default permissions, roles, plans, and sample data
 * This follows the NestJS rules for clean, type-safe code
 */
async function seedDatabase(): Promise<void> {
  console.log('🌱 Starting database seeding...');

  try {
    // 1. Create default permissions
    console.log('📋 Creating default permissions...');
    await createDefaultPermissions();

    // 2. Create default billing plans
    console.log('💰 Creating default billing plans...');
    await createDefaultPlans();

    // 3. Create sample tenant with admin user
    console.log('🏢 Creating sample tenant...');
    const tenant = await createSampleTenant();

    // 4. Create default roles for the tenant
    console.log('👥 Creating default roles...');
    await createDefaultRoles(tenant.id);

    // 5. Setup admin user and membership
    console.log('👤 Creating admin user...');
    await createAdminUser(tenant.id);

    console.log('✅ Database seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
}

async function createDefaultPermissions(): Promise<void> {
  const permissions = [
    // Tenant management
    { name: 'manage:tenant', resource: 'tenant', action: 'manage', description: 'Full tenant management access' },
    { name: 'view:tenant', resource: 'tenant', action: 'view', description: 'View tenant information' },
    { name: 'update:tenant', resource: 'tenant', action: 'update', description: 'Update tenant settings' },

    // User management
    { name: 'manage:users', resource: 'users', action: 'manage', description: 'Full user management access' },
    { name: 'view:users', resource: 'users', action: 'view', description: 'View user list and profiles' },
    { name: 'invite:users', resource: 'users', action: 'invite', description: 'Invite new users to tenant' },
    { name: 'remove:users', resource: 'users', action: 'remove', description: 'Remove users from tenant' },

    // Role and permission management
    { name: 'manage:roles', resource: 'roles', action: 'manage', description: 'Manage roles and permissions' },
    { name: 'view:roles', resource: 'roles', action: 'view', description: 'View roles and permissions' },
    { name: 'assign:roles', resource: 'roles', action: 'assign', description: 'Assign roles to users' },

    // API key management
    { name: 'manage:api-keys', resource: 'api-keys', action: 'manage', description: 'Manage API keys' },
    { name: 'view:api-keys', resource: 'api-keys', action: 'view', description: 'View API keys' },
    { name: 'create:api-keys', resource: 'api-keys', action: 'create', description: 'Create new API keys' },
    { name: 'revoke:api-keys', resource: 'api-keys', action: 'revoke', description: 'Revoke API keys' },

    // Billing management
    { name: 'manage:billing', resource: 'billing', action: 'manage', description: 'Manage billing and subscriptions' },
    { name: 'view:billing', resource: 'billing', action: 'view', description: 'View billing information' },
    { name: 'update:billing', resource: 'billing', action: 'update', description: 'Update billing details' },

    // Webhook management
    { name: 'manage:webhooks', resource: 'webhooks', action: 'manage', description: 'Manage webhook endpoints' },
    { name: 'view:webhooks', resource: 'webhooks', action: 'view', description: 'View webhook endpoints and deliveries' },
    { name: 'test:webhooks', resource: 'webhooks', action: 'test', description: 'Test webhook endpoints' },

    // File management
    { name: 'manage:files', resource: 'files', action: 'manage', description: 'Manage file uploads and storage' },
    { name: 'view:files', resource: 'files', action: 'view', description: 'View uploaded files' },
    { name: 'upload:files', resource: 'files', action: 'upload', description: 'Upload new files' },
    { name: 'delete:files', resource: 'files', action: 'delete', description: 'Delete files' },

    // Audit logs
    { name: 'view:audit-logs', resource: 'audit-logs', action: 'view', description: 'View audit logs and activity' },
    { name: 'export:audit-logs', resource: 'audit-logs', action: 'export', description: 'Export audit logs' },

    // Analytics and reporting
    { name: 'view:analytics', resource: 'analytics', action: 'view', description: 'View analytics and reports' },
    { name: 'export:analytics', resource: 'analytics', action: 'export', description: 'Export analytics data' },
  ];

  for (const permission of permissions) {
    await prisma.permission.upsert({
      where: { name: permission.name },
      update: {},
      create: permission,
    });
  }

  console.log(`✅ Created ${permissions.length} permissions`);
}

async function createDefaultPlans(): Promise<void> {
  const plans = [
    {
      name: 'Starter',
      slug: 'starter',
      description: 'Perfect for small teams getting started',
      price: 29.00,
      currency: 'USD',
      interval: 'monthly',
      features: {
        users: 5,
        apiCalls: 10000,
        storage: '1GB',
        webhooks: 10,
        support: 'email',
      },
      limits: {
        maxUsers: 5,
        maxApiCallsPerMonth: 10000,
        maxStorageBytes: 1073741824, // 1GB
        maxWebhooks: 10,
      },
      isActive: true,
    },
    {
      name: 'Professional',
      slug: 'professional',
      description: 'For growing businesses with advanced needs',
      price: 99.00,
      currency: 'USD',
      interval: 'monthly',
      features: {
        users: 25,
        apiCalls: 100000,
        storage: '10GB',
        webhooks: 100,
        support: 'priority',
        customDomain: true,
      },
      limits: {
        maxUsers: 25,
        maxApiCallsPerMonth: 100000,
        maxStorageBytes: 10737418240, // 10GB
        maxWebhooks: 100,
      },
      isActive: true,
    },
    {
      name: 'Enterprise',
      slug: 'enterprise',
      description: 'For large organizations with custom requirements',
      price: 299.00,
      currency: 'USD',
      interval: 'monthly',
      features: {
        users: 'unlimited',
        apiCalls: 'unlimited',
        storage: '100GB',
        webhooks: 'unlimited',
        support: 'dedicated',
        customDomain: true,
        sso: true,
        auditLogs: true,
      },
      limits: {
        maxUsers: -1, // -1 means unlimited
        maxApiCallsPerMonth: -1,
        maxStorageBytes: 107374182400, // 100GB
        maxWebhooks: -1,
      },
      isActive: true,
    },
  ];

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { slug: plan.slug },
      update: {},
      create: plan,
    });
  }

  console.log(`✅ Created ${plans.length} billing plans`);
}

async function createSampleTenant(): Promise<{ id: string; slug: string }> {
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-tenant' },
    update: {},
    create: {
      slug: 'demo-tenant',
      name: 'Demo Tenant',
      description: 'Sample tenant for demonstration purposes',
      status: 'ACTIVE',
      timezone: 'UTC',
      locale: 'en',
      settings: {
        allowUserRegistration: false,
        requireEmailVerification: true,
        sessionTimeoutMinutes: 60,
        maxLoginAttempts: 5,
      },
      metadata: {
        createdBy: 'system',
        environment: 'development',
      },
    },
  });

  console.log(`✅ Created tenant: ${tenant.name} (${tenant.slug})`);
  return tenant;
}

async function createDefaultRoles(tenantId: string): Promise<void> {
  const roles = [
    {
      tenantId,
      name: 'Owner',
      slug: 'owner',
      description: 'Full access to all tenant resources and settings',
      isSystem: true,
      permissions: [
        'manage:tenant', 'manage:users', 'manage:roles', 'manage:api-keys',
        'manage:billing', 'manage:webhooks', 'manage:files', 'view:audit-logs',
        'export:audit-logs', 'view:analytics', 'export:analytics'
      ],
    },
    {
      tenantId,
      name: 'Admin',
      slug: 'admin',
      description: 'Administrative access to most tenant resources',
      isSystem: true,
      permissions: [
        'view:tenant', 'update:tenant', 'manage:users', 'manage:roles',
        'manage:api-keys', 'view:billing', 'manage:webhooks', 'manage:files',
        'view:audit-logs', 'view:analytics'
      ],
    },
    {
      tenantId,
      name: 'Member',
      slug: 'member',
      description: 'Standard member access to basic resources',
      isSystem: true,
      permissions: [
        'view:tenant', 'view:users', 'view:api-keys', 'create:api-keys',
        'upload:files', 'view:files'
      ],
    },
    {
      tenantId,
      name: 'Viewer',
      slug: 'viewer',
      description: 'Read-only access to tenant resources',
      isSystem: true,
      permissions: [
        'view:tenant', 'view:users', 'view:files'
      ],
    },
  ];

  for (const roleData of roles) {
    const { permissions, ...roleInfo } = roleData;

    const role = await prisma.role.upsert({
      where: {
        tenantId_slug: {
          tenantId: roleInfo.tenantId,
          slug: roleInfo.slug,
        },
      },
      update: {},
      create: roleInfo,
    });

    // Assign permissions to role
    for (const permissionName of permissions) {
      const permission = await prisma.permission.findUnique({
        where: { name: permissionName },
      });

      if (permission) {
        await prisma.rolePermission.upsert({
          where: {
            roleId_permissionId: {
              roleId: role.id,
              permissionId: permission.id,
            },
          },
          update: {},
          create: {
            roleId: role.id,
            permissionId: permission.id,
          },
        });
      }
    }

    console.log(`✅ Created role: ${role.name} with ${permissions.length} permissions`);
  }
}

async function createAdminUser(tenantId: string): Promise<void> {
  const hashedPassword = await argon2.hash('admin123!');

  const user = await prisma.user.upsert({
    where: { email: 'admin@demo-tenant.local' },
    update: {},
    create: {
      email: 'admin@demo-tenant.local',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      status: 'ACTIVE',
      emailVerified: true,
      metadata: {
        createdBy: 'system',
        isDemo: true,
      },
    },
  });

  // Get the owner role
  const ownerRole = await prisma.role.findUnique({
    where: {
      tenantId_slug: {
        tenantId,
        slug: 'owner',
      },
    },
  });

  if (ownerRole) {
    // Create membership
    await prisma.membership.upsert({
      where: {
        tenantId_userId: {
          tenantId,
          userId: user.id,
        },
      },
      update: {},
      create: {
        tenantId,
        userId: user.id,
        roleId: ownerRole.id,
        isActive: true,
      },
    });

    // Connect user to tenant (for many-to-many relation)
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        users: {
          connect: { id: user.id },
        },
      },
    });

    console.log(`✅ Created admin user: ${user.email} with Owner role`);
  }
}

// Execute the seed function
seedDatabase()
  .catch((error: Error): void => {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  })
  .finally(async (): Promise<void> => {
    await prisma.$disconnect();
  });

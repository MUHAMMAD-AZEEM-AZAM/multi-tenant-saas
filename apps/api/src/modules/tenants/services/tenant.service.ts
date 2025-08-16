import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@/common/database/prisma.service';
import { CustomLogger } from '@/common/logging/logger.service';
import {
  CreateTenantDto,
  UpdateTenantDto,
  TenantResponseDto,
  TenantListResponseDto,
  AddTenantDomainDto,
  TenantDomainResponseDto,
} from '../dto/tenant.dto';
import { TenantStatus, Tenant, TenantDomain } from '@prisma/client';
import { randomBytes } from 'crypto';

/**
 * Tenant service for managing tenants and domains
 * Following NestJS rules: clean, type-safe, single responsibility
 */
@Injectable()
export class TenantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: CustomLogger,
  ) {}

  /**
   * Create a new tenant
   */
  async create(createTenantDto: CreateTenantDto): Promise<TenantResponseDto> {
    try {
      // Check if slug already exists
      const existingTenant = await this.prisma.tenant.findUnique({
        where: { slug: createTenantDto.slug },
      });

      if (existingTenant) {
        throw new ConflictException(`Tenant with slug '${createTenantDto.slug}' already exists`);
      }

      // Create tenant
      const tenant = await this.prisma.tenant.create({
        data: {
          slug: createTenantDto.slug,
          name: createTenantDto.name,
          description: createTenantDto.description,
          logoUrl: createTenantDto.logoUrl,
          primaryColor: createTenantDto.primaryColor,
          secondaryColor: createTenantDto.secondaryColor,
          timezone: createTenantDto.timezone || 'UTC',
          locale: createTenantDto.locale || 'en',
          metadata: createTenantDto.metadata,
          settings: createTenantDto.settings,
        },
      });

      this.logger.info('Tenant created', {
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
        tenantName: tenant.name,
      });

      return this.mapToResponseDto(tenant);
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }

      this.logger.error('Failed to create tenant', (error as Error).stack, {
        error: (error as Error).message,
        slug: createTenantDto.slug,
      });

      throw new BadRequestException('Failed to create tenant');
    }
  }

  /**
   * Find all tenants with pagination
   */
  async findAll(page = 1, limit = 10): Promise<TenantListResponseDto> {
    try {
      const skip = (page - 1) * limit;

      const [tenants, total] = await Promise.all([
        this.prisma.tenant.findMany({
          skip,
          take: limit,
          where: {
            deletedAt: null,
          },
          orderBy: {
            createdAt: 'desc',
          },
        }),
        this.prisma.tenant.count({
          where: {
            deletedAt: null,
          },
        }),
      ]);

      const totalPages = Math.ceil(total / limit);

      this.logger.debug('Tenants fetched', {
        count: tenants.length,
        total,
        page,
        limit,
      });

      return {
        tenants: tenants.map(tenant => this.mapToResponseDto(tenant)),
        total,
        page,
        limit,
        totalPages,
      };
    } catch (error) {
      this.logger.error('Failed to fetch tenants', (error as Error).stack, {
        error: (error as Error).message,
      });
      throw new BadRequestException('Failed to fetch tenants');
    }
  }

  /**
   * Find tenant by ID
   */
  async findById(id: string): Promise<Tenant | null> {
    try {
      const tenant = await this.prisma.tenant.findUnique({
        where: {
          id,
          deletedAt: null,
        },
        include: {
          domains: true,
        },
      });

      if (!tenant) {
        return null;
      }

      this.logger.debug('Tenant found by ID', {
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
      });

      return tenant;
    } catch (error) {
      this.logger.error('Failed to find tenant by ID', (error as Error).stack, {
        error: (error as Error).message,
        tenantId: id,
      });
      return null;
    }
  }

  /**
   * Find tenant by slug
   */
  async findBySlug(slug: string): Promise<Tenant | null> {
    try {
      const tenant = await this.prisma.tenant.findUnique({
        where: {
          slug,
          deletedAt: null,
        },
        include: {
          domains: true,
        },
      });

      if (!tenant) {
        return null;
      }

      this.logger.debug('Tenant found by slug', {
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
      });

      return tenant;
    } catch (error) {
      this.logger.error('Failed to find tenant by slug', (error as Error).stack, {
        error: (error as Error).message,
        slug,
      });
      return null;
    }
  }

  /**
   * Find tenant by domain
   */
  async findByDomain(domain: string): Promise<Tenant | null> {
    try {
      const tenantDomain = await this.prisma.tenantDomain.findFirst({
        where: {
          domain,
          isVerified: true,
          tenant: {
            deletedAt: null,
          },
        },
        include: {
          tenant: true,
        },
      });

      if (!tenantDomain || !tenantDomain.tenant) {
        return null;
      }

      this.logger.debug('Tenant found by domain', {
        tenantId: tenantDomain.tenant.id,
        tenantSlug: tenantDomain.tenant.slug,
        domain,
      });

      return tenantDomain.tenant;
    } catch (error) {
      this.logger.error('Failed to find tenant by domain', (error as Error).stack, {
        error: (error as Error).message,
        domain,
      });
      return null;
    }
  }

  /**
   * Get tenant by ID (throws if not found)
   */
  async findByIdOrThrow(id: string): Promise<TenantResponseDto> {
    const tenant = await this.findById(id);
    
    if (!tenant) {
      throw new NotFoundException(`Tenant with ID '${id}' not found`);
    }

    return this.mapToResponseDto(tenant);
  }

  /**
   * Update tenant
   */
  async update(id: string, updateTenantDto: UpdateTenantDto): Promise<TenantResponseDto> {
    try {
      // Check if tenant exists
      const existingTenant = await this.findById(id);
      if (!existingTenant) {
        throw new NotFoundException(`Tenant with ID '${id}' not found`);
      }

      // Update tenant
      const tenant = await this.prisma.tenant.update({
        where: { id },
        data: {
          name: updateTenantDto.name,
          description: updateTenantDto.description,
          status: updateTenantDto.status,
          logoUrl: updateTenantDto.logoUrl,
          primaryColor: updateTenantDto.primaryColor,
          secondaryColor: updateTenantDto.secondaryColor,
          timezone: updateTenantDto.timezone,
          locale: updateTenantDto.locale,
          metadata: updateTenantDto.metadata,
          settings: updateTenantDto.settings,
        },
      });

      this.logger.info('Tenant updated', {
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
        changes: Object.keys(updateTenantDto),
      });

      return this.mapToResponseDto(tenant);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error('Failed to update tenant', (error as Error).stack, {
        error: (error as Error).message,
        tenantId: id,
      });

      throw new BadRequestException('Failed to update tenant');
    }
  }

  /**
   * Soft delete tenant
   */
  async delete(id: string): Promise<void> {
    try {
      // Check if tenant exists
      const existingTenant = await this.findById(id);
      if (!existingTenant) {
        throw new NotFoundException(`Tenant with ID '${id}' not found`);
      }

      // Soft delete tenant
      await this.prisma.tenant.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          status: TenantStatus.DELETED,
        },
      });

      this.logger.info('Tenant deleted', {
        tenantId: id,
        tenantSlug: existingTenant.slug,
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error('Failed to delete tenant', (error as Error).stack, {
        error: (error as Error).message,
        tenantId: id,
      });

      throw new BadRequestException('Failed to delete tenant');
    }
  }

  /**
   * Add custom domain to tenant
   */
  async addDomain(tenantId: string, addDomainDto: AddTenantDomainDto): Promise<TenantDomainResponseDto> {
    try {
      // Check if tenant exists
      const tenant = await this.findById(tenantId);
      if (!tenant) {
        throw new NotFoundException(`Tenant with ID '${tenantId}' not found`);
      }

      // Check if domain already exists
      const existingDomain = await this.prisma.tenantDomain.findUnique({
        where: { domain: addDomainDto.domain },
      });

      if (existingDomain) {
        throw new ConflictException(`Domain '${addDomainDto.domain}' is already registered`);
      }

      // Generate verification token
      const verificationToken = this.generateVerificationToken();

      // Create domain
      const domain = await this.prisma.tenantDomain.create({
        data: {
          tenantId,
          domain: addDomainDto.domain,
          verificationToken,
        },
      });

      this.logger.info('Domain added to tenant', {
        tenantId,
        domainId: domain.id,
        domain: domain.domain,
      });

      return this.mapDomainToResponseDto(domain);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ConflictException) {
        throw error;
      }

      this.logger.error('Failed to add domain to tenant', (error as Error).stack, {
        error: (error as Error).message,
        tenantId,
        domain: addDomainDto.domain,
      });

      throw new BadRequestException('Failed to add domain to tenant');
    }
  }

  /**
   * Verify domain ownership
   */
  async verifyDomain(tenantId: string, domainId: string): Promise<TenantDomainResponseDto> {
    try {
      // Find domain
      const domain = await this.prisma.tenantDomain.findFirst({
        where: {
          id: domainId,
          tenantId,
        },
      });

      if (!domain) {
        throw new NotFoundException('Domain not found');
      }

      if (domain.isVerified) {
        return this.mapDomainToResponseDto(domain);
      }

      // TODO: Implement actual domain verification logic
      // This could involve DNS TXT record verification, file upload verification, etc.
      // For now, we'll simulate the verification
      const isVerified = await this.performDomainVerification(domain.domain, domain.verificationToken);

      if (!isVerified) {
        throw new BadRequestException('Domain verification failed');
      }

      // Update domain as verified
      const verifiedDomain = await this.prisma.tenantDomain.update({
        where: { id: domainId },
        data: {
          isVerified: true,
          verificationToken: null,
        },
      });

      this.logger.info('Domain verified', {
        tenantId,
        domainId,
        domain: verifiedDomain.domain,
      });

      return this.mapDomainToResponseDto(verifiedDomain);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error('Failed to verify domain', (error as Error).stack, {
        error: (error as Error).message,
        tenantId,
        domainId,
      });

      throw new BadRequestException('Failed to verify domain');
    }
  }

  /**
   * Get tenant domains
   */
  async getDomains(tenantId: string): Promise<TenantDomainResponseDto[]> {
    try {
      const domains = await this.prisma.tenantDomain.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
      });

      return domains.map(domain => this.mapDomainToResponseDto(domain));
    } catch (error) {
      this.logger.error('Failed to fetch tenant domains', (error as Error).stack, {
        error: (error as Error).message,
        tenantId,
      });
      throw new BadRequestException('Failed to fetch tenant domains');
    }
  }

  /**
   * Remove domain from tenant
   */
  async removeDomain(tenantId: string, domainId: string): Promise<void> {
    try {
      const domain = await this.prisma.tenantDomain.findFirst({
        where: {
          id: domainId,
          tenantId,
        },
      });

      if (!domain) {
        throw new NotFoundException('Domain not found');
      }

      await this.prisma.tenantDomain.delete({
        where: { id: domainId },
      });

      this.logger.info('Domain removed from tenant', {
        tenantId,
        domainId,
        domain: domain.domain,
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.logger.error('Failed to remove domain', (error as Error).stack, {
        error: (error as Error).message,
        tenantId,
        domainId,
      });

      throw new BadRequestException('Failed to remove domain');
    }
  }

  /**
   * Map Prisma tenant to response DTO
   */
  private mapToResponseDto(tenant: Tenant): TenantResponseDto {
    return {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      description: tenant.description || undefined,
      status: tenant.status,
      logoUrl: tenant.logoUrl || undefined,
      primaryColor: tenant.primaryColor || undefined,
      secondaryColor: tenant.secondaryColor || undefined,
      timezone: tenant.timezone,
      locale: tenant.locale,
      metadata: tenant.metadata as Record<string, any>,
      settings: tenant.settings as Record<string, any>,
      createdAt: tenant.createdAt,
      updatedAt: tenant.updatedAt,
      deletedAt: tenant.deletedAt || undefined,
    };
  }

  /**
   * Map Prisma tenant domain to response DTO
   */
  private mapDomainToResponseDto(domain: TenantDomain): TenantDomainResponseDto {
    return {
      id: domain.id,
      tenantId: domain.tenantId,
      domain: domain.domain,
      isVerified: domain.isVerified,
      verificationToken: domain.verificationToken || undefined,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
    };
  }

  /**
   * Generate verification token for domain verification
   */
  private generateVerificationToken(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Perform domain verification (placeholder implementation)
   */
  private async performDomainVerification(domain: string, token: string | null): Promise<boolean> {
    // TODO: Implement actual domain verification
    // This could involve:
    // 1. DNS TXT record verification
    // 2. File upload verification at domain/.well-known/
    // 3. Meta tag verification in HTML
    
    // For now, simulate verification
    this.logger.debug('Domain verification simulated', { domain, token });
    return true;
  }
}

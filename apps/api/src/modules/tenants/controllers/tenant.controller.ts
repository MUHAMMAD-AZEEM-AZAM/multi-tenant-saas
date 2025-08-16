import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
  ParseIntPipe,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { TenantService } from '../services/tenant.service';
import { JwtAuthGuard } from '@/modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@/modules/auth/guards/roles.guard';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import { CurrentTenant, TenantId } from '../decorators/current-tenant.decorator';
import { CurrentUser } from '@/modules/auth/decorators/current-user.decorator';
import {
  CreateTenantDto,
  UpdateTenantDto,
  TenantResponseDto,
  TenantListResponseDto,
  AddTenantDomainDto,
  TenantDomainResponseDto,
  TenantContext,
} from '../dto/tenant.dto';
import { MessageResponse } from '@/modules/auth/dto/auth-responses.dto';

/**
 * Tenant controller
 * Handles tenant CRUD operations and domain management
 * Following NestJS rules: clean, type-safe, proper error handling
 */
@ApiTags('Tenants')
@Controller('tenants')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  /**
   * Create a new tenant
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles('OWNER', 'ADMIN') // Only owners and admins can create tenants
  @ApiOperation({
    summary: 'Create tenant',
    description: 'Create a new tenant organization',
  })
  @ApiResponse({
    status: 201,
    description: 'Tenant created successfully',
    type: TenantResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: 409,
    description: 'Tenant slug already exists',
  })
  async create(
    @Body(ValidationPipe) createTenantDto: CreateTenantDto,
  ): Promise<TenantResponseDto> {
    return this.tenantService.create(createTenantDto);
  }

  /**
   * Get all tenants (with pagination)
   */
  @Get()
  @Roles('OWNER', 'ADMIN') // Only owners and admins can list all tenants
  @ApiOperation({
    summary: 'Get all tenants',
    description: 'Retrieve paginated list of all tenants',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Items per page (default: 10)',
  })
  @ApiResponse({
    status: 200,
    description: 'Tenants retrieved successfully',
    type: TenantListResponseDto,
  })
  async findAll(
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
    @Query('limit', new ParseIntPipe({ optional: true })) limit = 10,
  ): Promise<TenantListResponseDto> {
    return this.tenantService.findAll(page, limit);
  }

  /**
   * Get current tenant
   */
  @Get('current')
  @ApiOperation({
    summary: 'Get current tenant',
    description: 'Get information about the current tenant',
  })
  @ApiResponse({
    status: 200,
    description: 'Current tenant information',
    type: TenantResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Tenant not found',
  })
  async getCurrentTenant(
    @TenantId() tenantId: string,
  ): Promise<TenantResponseDto> {
    return this.tenantService.findByIdOrThrow(tenantId);
  }

  /**
   * Get tenant by ID
   */
  @Get(':id')
  @ApiOperation({
    summary: 'Get tenant by ID',
    description: 'Retrieve specific tenant by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Tenant UUID',
  })
  @ApiResponse({
    status: 200,
    description: 'Tenant found',
    type: TenantResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Tenant not found',
  })
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TenantResponseDto> {
    return this.tenantService.findByIdOrThrow(id);
  }

  /**
   * Update current tenant
   */
  @Put('current')
  @Roles('OWNER', 'ADMIN') // Only owners and admins can update tenant
  @ApiOperation({
    summary: 'Update current tenant',
    description: 'Update the current tenant information',
  })
  @ApiResponse({
    status: 200,
    description: 'Tenant updated successfully',
    type: TenantResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Tenant not found',
  })
  async updateCurrent(
    @TenantId() tenantId: string,
    @Body(ValidationPipe) updateTenantDto: UpdateTenantDto,
  ): Promise<TenantResponseDto> {
    return this.tenantService.update(tenantId, updateTenantDto);
  }

  /**
   * Update tenant by ID
   */
  @Put(':id')
  @Roles('OWNER', 'ADMIN') // Only owners and admins can update any tenant
  @ApiOperation({
    summary: 'Update tenant',
    description: 'Update specific tenant by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Tenant UUID',
  })
  @ApiResponse({
    status: 200,
    description: 'Tenant updated successfully',
    type: TenantResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input data',
  })
  @ApiResponse({
    status: 404,
    description: 'Tenant not found',
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ValidationPipe) updateTenantDto: UpdateTenantDto,
  ): Promise<TenantResponseDto> {
    return this.tenantService.update(id, updateTenantDto);
  }

  /**
   * Delete tenant by ID
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles('OWNER') // Only owners can delete tenants
  @ApiOperation({
    summary: 'Delete tenant',
    description: 'Soft delete specific tenant by ID',
  })
  @ApiParam({
    name: 'id',
    description: 'Tenant UUID',
  })
  @ApiResponse({
    status: 204,
    description: 'Tenant deleted successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Tenant not found',
  })
  async delete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.tenantService.delete(id);
  }

  // Domain Management Endpoints

  /**
   * Get current tenant domains
   */
  @Get('current/domains')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({
    summary: 'Get tenant domains',
    description: 'Get all domains for the current tenant',
  })
  @ApiResponse({
    status: 200,
    description: 'Tenant domains retrieved',
    type: [TenantDomainResponseDto],
  })
  async getCurrentTenantDomains(
    @TenantId() tenantId: string,
  ): Promise<TenantDomainResponseDto[]> {
    return this.tenantService.getDomains(tenantId);
  }

  /**
   * Add domain to current tenant
   */
  @Post('current/domains')
  @HttpCode(HttpStatus.CREATED)
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({
    summary: 'Add domain to tenant',
    description: 'Add a custom domain to the current tenant',
  })
  @ApiResponse({
    status: 201,
    description: 'Domain added successfully',
    type: TenantDomainResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid domain',
  })
  @ApiResponse({
    status: 409,
    description: 'Domain already exists',
  })
  async addDomainToCurrent(
    @TenantId() tenantId: string,
    @Body(ValidationPipe) addDomainDto: AddTenantDomainDto,
  ): Promise<TenantDomainResponseDto> {
    return this.tenantService.addDomain(tenantId, addDomainDto);
  }

  /**
   * Verify domain for current tenant
   */
  @Post('current/domains/:domainId/verify')
  @HttpCode(HttpStatus.OK)
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({
    summary: 'Verify domain',
    description: 'Verify ownership of a domain for the current tenant',
  })
  @ApiParam({
    name: 'domainId',
    description: 'Domain UUID',
  })
  @ApiResponse({
    status: 200,
    description: 'Domain verified successfully',
    type: TenantDomainResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Domain verification failed',
  })
  @ApiResponse({
    status: 404,
    description: 'Domain not found',
  })
  async verifyCurrentTenantDomain(
    @TenantId() tenantId: string,
    @Param('domainId', ParseUUIDPipe) domainId: string,
  ): Promise<TenantDomainResponseDto> {
    return this.tenantService.verifyDomain(tenantId, domainId);
  }

  /**
   * Remove domain from current tenant
   */
  @Delete('current/domains/:domainId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({
    summary: 'Remove domain',
    description: 'Remove a domain from the current tenant',
  })
  @ApiParam({
    name: 'domainId',
    description: 'Domain UUID',
  })
  @ApiResponse({
    status: 204,
    description: 'Domain removed successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Domain not found',
  })
  async removeCurrentTenantDomain(
    @TenantId() tenantId: string,
    @Param('domainId', ParseUUIDPipe) domainId: string,
  ): Promise<void> {
    await this.tenantService.removeDomain(tenantId, domainId);
  }

  /**
   * Get domains for specific tenant (admin only)
   */
  @Get(':id/domains')
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({
    summary: 'Get tenant domains by ID',
    description: 'Get all domains for a specific tenant (admin only)',
  })
  @ApiParam({
    name: 'id',
    description: 'Tenant UUID',
  })
  @ApiResponse({
    status: 200,
    description: 'Tenant domains retrieved',
    type: [TenantDomainResponseDto],
  })
  async getTenantDomains(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TenantDomainResponseDto[]> {
    return this.tenantService.getDomains(id);
  }

  /**
   * Add domain to specific tenant (admin only)
   */
  @Post(':id/domains')
  @HttpCode(HttpStatus.CREATED)
  @Roles('OWNER', 'ADMIN')
  @ApiOperation({
    summary: 'Add domain to tenant by ID',
    description: 'Add a custom domain to a specific tenant (admin only)',
  })
  @ApiParam({
    name: 'id',
    description: 'Tenant UUID',
  })
  @ApiResponse({
    status: 201,
    description: 'Domain added successfully',
    type: TenantDomainResponseDto,
  })
  async addDomainToTenant(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(ValidationPipe) addDomainDto: AddTenantDomainDto,
  ): Promise<TenantDomainResponseDto> {
    return this.tenantService.addDomain(id, addDomainDto);
  }

  /**
   * Health check endpoint
   */
  @Get('health')
  @ApiOperation({
    summary: 'Tenant service health check',
    description: 'Check if tenant service is operational',
  })
  @ApiResponse({
    status: 200,
    description: 'Service is healthy',
  })
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
    };
  }
}

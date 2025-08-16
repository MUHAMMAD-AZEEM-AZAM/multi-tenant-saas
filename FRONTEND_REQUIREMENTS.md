# Frontend Requirements - Multi-Tenant SaaS Boilerplate

## Overview
This document outlines the frontend requirements for integrating with the multi-tenant SaaS backend APIs built with NestJS. The frontend will be built with Next.js 14 using App Router.

## Technology Stack
- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS
- **State Management:** TanStack Query + Zustand
- **Forms:** React Hook Form + Zod validation
- **UI Components:** Headless UI / Radix UI
- **Authentication:** NextAuth.js (Auth.js)
- **HTTP Client:** Native fetch with TanStack Query

## Architecture Requirements

### Multi-Tenant Routing
- **Tenant Resolution:** Middleware to resolve tenant from subdomain/custom domain
- **Context Provider:** Global tenant context throughout the application
- **Route Protection:** Tenant-specific route access control
- **Domain Mapping:** Support for custom domain mapping

### Authentication Flow
- **JWT Integration:** Seamless integration with backend JWT authentication
- **Session Management:** Secure session handling with NextAuth.js
- **Role-Based UI:** Show/hide components based on user permissions
- **Social Login:** Optional OAuth providers (Google, Microsoft)

### API Integration Requirements

#### 1. Authentication Endpoints
```typescript
// Required API integrations
POST /api/auth/login
POST /api/auth/register
POST /api/auth/logout
POST /api/auth/refresh
GET  /api/auth/me
POST /api/auth/forgot-password
POST /api/auth/reset-password
```

#### 2. Tenant Management
```typescript
GET    /api/tenants/current
PUT    /api/tenants/current
POST   /api/tenants/domains
DELETE /api/tenants/domains/:id
GET    /api/tenants/settings
PUT    /api/tenants/settings
```

#### 3. User & Member Management
```typescript
GET    /api/users/me
PUT    /api/users/me
GET    /api/members
POST   /api/members/invite
PUT    /api/members/:id
DELETE /api/members/:id
GET    /api/roles
GET    /api/permissions
```

#### 4. API Keys Management
```typescript
GET    /api/api-keys
POST   /api/api-keys
PUT    /api/api-keys/:id
DELETE /api/api-keys/:id
POST   /api/api-keys/:id/rotate
```

#### 5. Billing Integration
```typescript
GET    /api/billing/subscription
POST   /api/billing/subscription
PUT    /api/billing/subscription
DELETE /api/billing/subscription
GET    /api/billing/invoices
GET    /api/billing/usage
POST   /api/billing/portal
```

#### 6. Audit Logs
```typescript
GET    /api/audit-logs
GET    /api/audit-logs/:id
```

#### 7. Webhooks Management
```typescript
GET    /api/webhooks
POST   /api/webhooks
PUT    /api/webhooks/:id
DELETE /api/webhooks/:id
POST   /api/webhooks/:id/test
GET    /api/webhooks/:id/deliveries
```

#### 8. File Management
```typescript
POST   /api/files/upload
GET    /api/files
GET    /api/files/:id
DELETE /api/files/:id
GET    /api/files/:id/download
```

#### 9. Email Management
```typescript
GET    /api/email/templates
POST   /api/email/templates
PUT    /api/email/templates/:id
DELETE /api/email/templates/:id
POST   /api/email/send
```

### Component Requirements

#### 1. Layout Components
- **AppShell:** Main application layout with navigation
- **Sidebar:** Collapsible navigation with role-based menu items
- **Header:** Tenant branding, user menu, notifications
- **Footer:** Basic footer with links

#### 2. Authentication Components
- **LoginForm:** Email/password login with social options
- **RegisterForm:** Tenant registration with validation
- **ForgotPasswordForm:** Password reset request
- **ResetPasswordForm:** New password form
- **AuthGuard:** Route protection wrapper

#### 3. Tenant Management Components
- **TenantSettings:** Tenant configuration form
- **DomainManagement:** Custom domain setup and verification
- **BrandingSettings:** Logo, colors, theme customization
- **OnboardingWizard:** Multi-step tenant setup

#### 4. User Management Components
- **UserProfile:** User settings and preferences
- **MemberList:** Team member management table
- **InviteModal:** Send member invitations
- **RoleSelector:** Role assignment component
- **PermissionMatrix:** Visual permission management

#### 5. Billing Components
- **SubscriptionCard:** Current plan display
- **PlanSelector:** Upgrade/downgrade plans
- **UsageMetrics:** Usage charts and limits
- **InvoiceHistory:** Billing history table
- **PaymentMethod:** Credit card management

#### 6. API Management Components
- **APIKeyList:** API key management table
- **CreateAPIKey:** API key creation form
- **APIKeyUsage:** Usage statistics and rate limits
- **APIDocumentation:** Interactive API docs

#### 7. Webhook Components
- **WebhookList:** Webhook endpoint management
- **WebhookForm:** Create/edit webhook endpoints
- **WebhookDeliveries:** Delivery history and retry
- **WebhookTester:** Test webhook endpoints

#### 8. File Management Components
- **FileUploader:** Drag-and-drop file upload
- **FileList:** File browser with search/filter
- **FilePreview:** File preview modal
- **StorageUsage:** Storage usage indicators

#### 9. Audit & Monitoring Components
- **AuditLogTable:** Searchable audit trail
- **ActivityFeed:** Recent activity stream
- **HealthStatus:** System health indicators
- **MetricsDashboard:** Usage and performance metrics

### State Management Requirements

#### Global State (Zustand)
```typescript
interface AppState {
  // Current tenant information
  tenant: Tenant | null;
  setTenant: (tenant: Tenant) => void;
  
  // Current user and permissions
  user: User | null;
  permissions: Permission[];
  setUser: (user: User) => void;
  
  // UI state
  sidebarOpen: boolean;
  theme: 'light' | 'dark';
  toggleSidebar: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  
  // Notifications
  notifications: Notification[];
  addNotification: (notification: Notification) => void;
  removeNotification: (id: string) => void;
}
```

#### Server State (TanStack Query)
- **Query Keys:** Consistent naming convention for caching
- **Optimistic Updates:** For create/update operations
- **Background Refetch:** Keep data fresh automatically
- **Error Handling:** Global error boundary and retry logic

### Form Validation Requirements

#### Validation Schemas (Zod)
```typescript
// User registration
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  tenantName: z.string().min(2),
  subdomain: z.string().min(3).max(20),
});

// Tenant settings
const tenantSettingsSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  logo: z.string().url().optional(),
  timezone: z.string(),
  locale: z.string(),
});
```

### Security Requirements

#### Client-Side Security
- **XSS Protection:** Sanitize user inputs and HTML content
- **CSRF Protection:** Include CSRF tokens in forms
- **Content Security Policy:** Strict CSP headers
- **Secure Storage:** Use httpOnly cookies for sensitive data

#### Permission-Based Rendering
```typescript
// Permission checking utilities
const usePermissions = () => {
  const { user } = useAppStore();
  return {
    canManageTeam: user?.permissions.includes('manage:team'),
    canViewBilling: user?.permissions.includes('view:billing'),
    canManageAPIKeys: user?.permissions.includes('manage:api-keys'),
  };
};
```

### Performance Requirements

#### Optimization Strategies
- **Code Splitting:** Route-based and component-based splitting
- **Image Optimization:** Next.js Image component for tenant assets
- **Caching:** Aggressive caching for static tenant assets
- **Lazy Loading:** Lazy load heavy components and modules
- **Bundle Analysis:** Monitor and optimize bundle sizes

#### Loading States
- **Skeleton Loaders:** For list views and cards
- **Progressive Loading:** Load critical content first
- **Error Boundaries:** Graceful error handling
- **Offline Support:** Basic offline functionality

### Accessibility Requirements

#### WCAG 2.1 AA Compliance
- **Keyboard Navigation:** Full keyboard accessibility
- **Screen Reader Support:** Proper ARIA labels and roles
- **Color Contrast:** Meet minimum contrast ratios
- **Focus Management:** Logical focus order and indicators

### Testing Requirements

#### Testing Strategy
- **Unit Tests:** Jest + React Testing Library
- **Integration Tests:** API integration tests
- **E2E Tests:** Playwright for critical user flows
- **Visual Regression:** Screenshot testing for UI consistency

#### TestSprite Integration
- **Automated Testing:** Integration with TestSprite for comprehensive testing
- **Test Coverage:** Minimum 80% test coverage for critical components
- **Cross-Browser Testing:** Ensure compatibility across browsers

## Development Workflow

### Local Development
```bash
# Development server
npm run dev

# Type checking
npm run type-check

# Linting
npm run lint

# Testing
npm run test
npm run test:e2e
```

### Environment Configuration
```typescript
// Environment variables required
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Build and Deployment
- **Static Generation:** Pre-generate static pages where possible
- **API Routes:** Minimal API routes for client-side only operations
- **Edge Runtime:** Use Edge Runtime for performance-critical routes
- **CDN Integration:** Optimize for CDN deployment (Vercel, Cloudflare)

## Integration Guidelines

### API Client Setup
```typescript
// API client configuration
const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
});

// Request interceptor for tenant context
apiClient.interceptors.request.use((config) => {
  const tenant = getTenantFromHost();
  if (tenant) {
    config.headers['X-Tenant-ID'] = tenant.id;
  }
  return config;
});
```

### Error Handling
```typescript
// Global error handling
const ErrorBoundary = ({ children }) => {
  return (
    <ErrorBoundary
      fallback={<ErrorFallback />}
      onError={(error, errorInfo) => {
        // Report to error tracking service
        captureException(error, errorInfo);
      }}
    >
      {children}
    </ErrorBoundary>
  );
};
```

## Future Enhancements

### Phase 2 Features
- **Real-time Updates:** WebSocket integration for live updates
- **Advanced Analytics:** Comprehensive analytics dashboard
- **Mobile App:** React Native companion app
- **Offline Support:** Enhanced offline capabilities
- **PWA Features:** Progressive Web App functionality

### Customization Features
- **Theme Builder:** Visual theme customization tool
- **Widget System:** Drag-and-drop dashboard widgets
- **Custom Fields:** Dynamic form field management
- **White-label:** Complete white-label customization

## Documentation Requirements

### Developer Documentation
- **Setup Guide:** Local development setup instructions
- **API Documentation:** Frontend API integration guide
- **Component Library:** Storybook component documentation
- **Deployment Guide:** Production deployment instructions

### User Documentation
- **Admin Guide:** Tenant administration documentation
- **User Manual:** End-user feature documentation
- **Integration Guide:** Third-party integration instructions
- **Troubleshooting:** Common issues and solutions

---

**Note:** This document will be updated as backend APIs are implemented and requirements evolve. All API endpoints and interfaces are subject to change during development.

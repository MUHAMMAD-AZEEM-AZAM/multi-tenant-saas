# Multi-Tenant SaaS Boilerplate

A scalable, service-agnostic multi-tenant SaaS boilerplate built with NestJS (backend) and Next.js (frontend), designed for rapid SaaS development with enterprise-grade security and tenant isolation.

## 🚀 Features

- **Multi-Tenant Architecture** with subdomain and custom domain support
- **Row-Level Security (RLS)** for complete tenant data isolation
- **JWT Authentication** with role-based access control (RBAC)
- **API Management** with tenant-scoped API keys
- **Billing Integration** with Stripe for subscriptions and metered usage
- **Background Jobs** with BullMQ and Redis
- **File Storage** with S3-compatible providers
- **Email Service** with multiple provider support
- **Audit Logging** for compliance and security
- **Webhook Management** for integrations
- **OpenAPI Documentation** with Swagger
- **Comprehensive Testing** with Jest and TestSprite

## 🏗️ Architecture

```
├── apps/
│   └── api/                 # NestJS Backend API
├── packages/               # Shared packages (future)
├── docs/                   # Documentation
├── scripts/                # Development scripts
└── docker-compose.yml      # Optional local services
```

## 🛠️ Technology Stack

### Backend (NestJS)
- **Framework:** NestJS 10 with TypeScript
- **Database:** PostgreSQL with Prisma ORM
- **Cache/Queue:** Redis with BullMQ
- **Authentication:** JWT with Passport
- **Security:** Helmet, CORS, Rate limiting, Argon2
- **Documentation:** OpenAPI/Swagger
- **Testing:** Jest with supertest

### Infrastructure
- **Database:** PostgreSQL 16+ with Row-Level Security
- **Cache:** Redis 7+ for sessions and queues
- **Storage:** S3-compatible (AWS S3, Cloudflare R2, MinIO)
- **Email:** Multi-provider support (Postmark, SendGrid, SES)
- **Monitoring:** OpenTelemetry, Sentry

## 🚦 Getting Started

### Prerequisites

- **Node.js** 20+ and npm 9+
- **PostgreSQL** 16+ (local or Docker)
- **Redis** 7+ (local or Docker)

### Quick Setup

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd multi-tenant-saas
   ```

2. **Run the setup script:**
   ```powershell
   # Windows PowerShell
   .\scripts\setup-dev.ps1
   
   # With Docker services (optional)
   .\scripts\setup-dev.ps1 -WithDocker
   ```

3. **Configure environment variables:**
   ```bash
   # Edit apps/api/.env with your database credentials
   cp apps/api/.env.example apps/api/.env
   ```

4. **Start the development server:**
   ```bash
   npm run dev:api
   ```

5. **Visit the API documentation:**
   - API: http://localhost:3001
   - Swagger Docs: http://localhost:3001/api/docs

### Manual Setup

If you prefer manual setup:

1. **Install dependencies:**
   ```bash
   npm install
   cd apps/api && npm install
   ```

2. **Set up PostgreSQL and Redis:**
   ```bash
   # Option 1: Using Docker
   docker-compose up -d postgres redis
   
   # Option 2: Install locally
   # Follow PostgreSQL and Redis installation guides
   ```

3. **Configure environment:**
   ```bash
   cp apps/api/.env.example apps/api/.env
   # Edit .env with your settings
   ```

4. **Initialize database:**
   ```bash
   cd apps/api
   npx prisma generate
   npx prisma migrate dev
   npx prisma db seed
   ```

## 📁 Project Structure

```
apps/api/src/
├── common/                 # Shared utilities and decorators
├── modules/               # Feature modules
│   ├── auth/              # Authentication & authorization
│   ├── tenants/           # Tenant management
│   ├── users/             # User management
│   ├── api-keys/          # API key management
│   ├── audit-logs/        # Audit logging
│   ├── webhooks/          # Webhook management
│   ├── files/             # File storage
│   ├── email/             # Email service
│   └── billing/           # Billing & subscriptions
├── shared/                # Cross-cutting concerns
└── main.ts                # Application entry point
```

## 🔐 Security Features

- **Tenant Isolation:** Row-Level Security (RLS) with PostgreSQL
- **Authentication:** JWT tokens with refresh token rotation
- **Authorization:** Role-based access control (RBAC)
- **Rate Limiting:** Per-tenant and per-IP rate limits
- **Input Validation:** class-validator for all inputs
- **Password Security:** Argon2 hashing
- **CORS Protection:** Configurable CORS policies
- **Security Headers:** Helmet.js integration
- **Audit Logging:** Complete action trails

## 🔑 Multi-Tenant Features

### Tenant Discovery
- Subdomain-based routing (tenant.yourapp.com)
- Custom domain mapping with verification
- Tenant context propagation throughout the application

### Data Isolation
- Row-Level Security (RLS) policies
- Tenant-scoped database queries
- Isolated file storage per tenant
- Tenant-specific configurations

### Scalability
- Horizontal scaling support
- Tenant-specific rate limiting
- Background job processing per tenant
- Caching strategies per tenant

## 🧪 Testing

The project uses Jest for unit and integration testing, with TestSprite integration for comprehensive end-to-end testing.

```bash
# Run unit tests
npm run test:api

# Run e2e tests
npm run test:e2e:api

# Run tests with coverage
npm run test:cov:api

# Run TestSprite (when implemented)
npm run test:sprite
```

## 📚 API Documentation

The API is fully documented using OpenAPI/Swagger:

- **Local:** http://localhost:3001/api/docs
- **Endpoints:** RESTful API with versioning
- **Authentication:** Bearer token or API key
- **Rate Limiting:** Per-tenant limits

### Key Endpoints

- `POST /api/auth/login` - User authentication
- `GET /api/tenants/current` - Current tenant info
- `GET /api/users/me` - Current user profile
- `POST /api/api-keys` - Create API key
- `GET /api/audit-logs` - Audit trail
- `POST /api/webhooks` - Create webhook

## 🚀 Deployment

### Environment Configuration

```bash
# Production environment variables
NODE_ENV=production
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
JWT_SECRET=your-production-secret
```

### Docker Deployment

```bash
# Build and run with Docker
docker build -t multi-tenant-api apps/api
docker run -p 3001:3001 multi-tenant-api
```

### Platform Deployment

Compatible with:
- **Render** / **Fly.io** / **Railway**
- **AWS ECS** / **Google Cloud Run**
- **Heroku** with PostgreSQL and Redis add-ons
- **Self-hosted** with Docker Compose

## 🛣️ Roadmap

See [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) for the complete development roadmap.

### Current Status: ✅ Project Structure Setup

- [x] Project structure and configuration
- [ ] Database schema and Prisma setup
- [ ] Core infrastructure (Redis, BullMQ, logging)
- [ ] Authentication and security modules
- [ ] Tenant management system
- [ ] User management and RBAC
- [ ] API keys management
- [ ] And more...

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Follow the coding standards in [nestJs-rules.md](./nestJs-rules.md)
4. Write tests for new features
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation:** [Frontend Requirements](./FRONTEND_REQUIREMENTS.md)
- **Issues:** Create an issue for bug reports
- **Discussions:** Use discussions for questions

## 🏢 Enterprise

For enterprise support, custom implementations, or consulting services, please contact us.

---

**Built with ❤️ for the SaaS community**

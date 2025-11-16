# AGENTS.md

AI Assistant guide for the Datadog CSPM Report Generator project.

## Project Overview

**Stack**: React (frontend) + Node.js/Express (backend) + nginx (proxy)  
**Deployment**: Google Cloud Run (hybrid/sidecar architecture)  
**Testing**: Vitest (unit) + Playwright (e2e)  
**Package Manager**: npm

## Setup Commands

```bash
# Install dependencies
npm install

# Start frontend dev server (port 5173)
npm run dev

# Start backend server (port 3002)
npm run backend

# Start both frontend and backend
npm run dev:all

# Build frontend for production
npm run build
```

## Local Testing

```bash
# Test with Docker Compose (simulates Cloud Run)
./scripts/test-local.sh

# Test AI enrichment endpoints
./scripts/test-ai-api.sh

# Verify API credentials
./scripts/verify-credentials.sh

# Run unit tests
npm test

# Run unit tests with coverage
npm run test:coverage

# Run unit tests with UI
npm run test:ui

# Run e2e tests with Playwright
npm run test:e2e

# Run e2e tests with UI
npm run test:e2e:ui
```

## Deployment

```bash
# Deploy to Cloud Run (hybrid/sidecar architecture)
./deploy-cloud-run.sh

# Troubleshoot deployed service
./scripts/troubleshoot-sidecar.sh
```

## Code Style

- **JavaScript/Node.js**: ES modules (`import`/`export`)
- **React**: Functional components with hooks
- **Quotes**: Single quotes preferred
- **Async/Await**: Preferred over promises
- **Error Handling**: Try/catch with proper logging

## Project Structure

```
├── server/              # Express backend
│   ├── index.js        # Main server (trust proxy + CORS configured)
│   └── validation.js   # Zod schemas
├── src/                # React frontend
│   ├── App.tsx         # Main React component
│   ├── components/     # React components
│   ├── services/       # API and service clients
│   └── types/          # TypeScript types
├── scripts/            # Utility scripts (test, troubleshoot)
│   ├── test-ai-api.sh  # Test AI endpoints
│   ├── test-local.sh   # Local Docker testing
│   ├── troubleshoot-sidecar.sh # Cloud Run diagnostics
│   └── verify-credentials.sh # Verify API keys
├── docs/               # Documentation (organized by category)
│   ├── troubleshooting/ # Issue resolution guides
│   ├── deployment/     # Deployment guides
│   ├── setup/          # Configuration guides
│   └── README.md       # Documentation index
├── tests/              # E2E tests (Playwright)
├── alternatives/       # Alternative deployment options
├── Dockerfile          # Multi-stage build (nginx + backend)
├── nginx.conf          # Production nginx config
├── docker-compose.yaml # Local testing setup
└── deploy-cloud-run.sh # Main deployment script
```

## Key Files

| File | Purpose |
|------|---------|
| `server/index.js` | Backend API (Datadog + Gemini integration) |
| `server/validation.js` | Request validation schemas |
| `frontend/src/App.jsx` | Main React component |
| `Dockerfile` | Multi-stage build (nginx + backend images) |
| `nginx.conf` | Production nginx configuration |
| `deploy-cloud-run.sh` | Cloud Run deployment script |
| `.env` | Environment variables (not in git) |
| `.env.example` | Environment variables template |

## Testing Guidelines

### Unit Tests (Vitest)

```bash
# Run all tests
npm test

# Run specific test file
npm test -- server/validation.test.js

# Run tests matching pattern
npm test -- -t "API validation"

# Watch mode
npm run test:watch
```

### E2E Tests (Playwright)

```bash
# Run all e2e tests
npm run test:e2e

# Debug mode
npm run test:e2e:debug

# Interactive UI
npm run test:e2e:ui
```

### Before Committing

1. Run `npm test` - All unit tests must pass
2. Run `npm run test:e2e` - All e2e tests must pass
3. Fix any linter warnings
4. Test locally with `./test-local.sh` if changing deployment files

## Common Development Tasks

### Add New API Endpoint

1. Add route in `server/index.js`
2. Add validation schema in `server/validation.js`
3. Add request/response types in frontend
4. Add unit tests
5. Update documentation

### Modify Deployment

1. Update `Dockerfile` for container changes
2. Update `nginx.conf` for routing changes
3. Update `deploy-cloud-run.sh` for configuration changes
4. Test locally with `./test-local.sh`
5. Deploy with `./deploy-cloud-run.sh`

### Debug Production Issues

1. Run `./troubleshoot-sidecar.sh` for diagnostics
2. Check Cloud Run logs in GCP Console
3. Check Datadog APM for traces
4. Review `docs/troubleshooting/` for common issues

## Important Configuration

### Backend (server/index.js)

- ✅ **Trust Proxy**: Enabled (`app.set('trust proxy', true)`)
- ✅ **CORS**: Configured for sidecar (allows no-origin requests)
- ✅ **Rate Limiting**: Per-IP with Express rate limit
- ✅ **Security**: Helmet.js for security headers
- ✅ **Validation**: Zod schemas for all endpoints
- ✅ **APM**: Datadog tracing via dd-trace (server/tracer.js)

### Frontend (src/)

- ✅ **RUM**: Datadog Real User Monitoring (src/services/datadog-rum.ts)
- ✅ **Error Tracking**: Automatic error logging to Datadog RUM
- ✅ **Session Replay**: Visual recordings of user sessions
- ✅ **Performance**: Core Web Vitals and page load tracking
- ✅ **Distributed Tracing**: Frontend-to-backend trace correlation

### Deployment (Dockerfile)

- **Stage 1**: Build nginx image
- **Stage 2**: Build backend image
- Both deployed as single Cloud Run service

## Documentation

- **Quick Start**: [`QUICK_START.md`](QUICK_START.md)
- **Complete Docs**: [`docs/README.md`](docs/README.md)
- **Deployment**: [`docs/deployment/DEPLOYMENT_GUIDE.md`](docs/deployment/DEPLOYMENT_GUIDE.md)
- **Datadog RUM**: [`docs/setup/DATADOG_RUM_SETUP.md`](docs/setup/DATADOG_RUM_SETUP.md)
- **Troubleshooting**: [`docs/troubleshooting/QUICK_TROUBLESHOOT.md`](docs/troubleshooting/QUICK_TROUBLESHOOT.md)
- **Architecture**: [`docs/deployment/IMPLEMENTATION_SUMMARY.md`](docs/deployment/IMPLEMENTATION_SUMMARY.md)

## Environment Variables

Copy `.env.example` to `.env` and configure:

**Required**:
- `DD_API_KEY` - Datadog API key (backend)
- `DD_APP_KEY` - Datadog APP key (backend)
- `GEMINI_API_KEY` - Google Gemini API key
- `GCP_PROJECT_ID` - Google Cloud project ID

**Optional Backend**:
- `DD_SITE` - Datadog site (default: datadoghq.com)
- `GCP_REGION` - Cloud Run region (default: us-central1)
- `LOG_LEVEL` - Logging level (default: info)

**Optional Frontend (RUM)**:
- `VITE_DD_RUM_APPLICATION_ID` - Datadog RUM application ID
- `VITE_DD_RUM_CLIENT_TOKEN` - Datadog RUM client token
- `VITE_DD_SITE` - Datadog site (default: datadoghq.com)
- `VITE_DD_SERVICE` - Service name (default: datadog-cspm-report-generator)
- `VITE_DD_ENV` - Environment (default: development)
- `VITE_DD_VERSION` - Version (default: 1.0.0)

See [`.env.example`](.env.example) for complete list.

## CI/CD

Currently manual deployment via `./deploy-cloud-run.sh`.

To add CI/CD:
1. Create `.github/workflows/deploy.yml`
2. Add GCP service account credentials to GitHub Secrets
3. Configure workflow to run on push to main

## Best Practices

### Code Changes

- **Always test locally first** with `./scripts/test-local.sh`
- **Test AI endpoints** with `./scripts/test-ai-api.sh`
- **Add tests** for new features
- **Update documentation** when changing APIs
- **Check Datadog APM** after deploying

### Deployment

- **Review logs** after deployment
- **Test health endpoints** before considering deploy successful
- **Monitor Datadog** for errors or performance issues
- **Use troubleshooting script** `./scripts/troubleshoot-sidecar.sh` if issues occur

### Security

- **Never commit** `.env` or secrets
- **Always validate** user input with Zod schemas
- **Keep dependencies** updated
- **Review security headers** in Helmet configuration

## Quick Reference

| Task | Command |
|------|---------|
| **Install** | `npm install` |
| **Dev (frontend)** | `npm run dev` |
| **Dev (backend)** | `npm run backend` |
| **Dev (both)** | `npm run dev:all` |
| **Test unit** | `npm test` |
| **Test e2e** | `npm run test:e2e` |
| **Build** | `npm run build` |
| **Deploy** | `./deploy-cloud-run.sh` |
| **Test local** | `./scripts/test-local.sh` |
| **Test AI API** | `./scripts/test-ai-api.sh` |
| **Verify creds** | `./scripts/verify-credentials.sh` |
| **Troubleshoot** | `./scripts/troubleshoot-sidecar.sh` |

## Links

- [Main README](README.md)
- [Documentation Index](docs/README.md) ⭐ Complete documentation catalog
- [Quick Start Guide](QUICK_START.md)
- [Project Organization](PROJECT_ORGANIZATION.md)
- [Reorganization Summary](REORGANIZATION_COMPLETE.md) - Recent file organization

### Key Documentation

- **[Scripts Documentation](scripts/README.md)** - All utility scripts
- **[Troubleshooting Guide](docs/troubleshooting/README.md)** - Issue resolution  
- **[Deployment Guide](docs/deployment/DEPLOYMENT_GUIDE.md)** - Full deployment docs
- **[Gemini API Setup](docs/setup/GEMINI_API_SETUP.md)** - AI configuration
- **[User Sidebar Guide](docs/setup/USER_SIDEBAR.md)** - User profile sidebar (NEW)
- **[Recent Fixes](docs/troubleshooting/AI_API_FIX_COMPLETE.md)** - Latest AI fixes (2025-11-16)

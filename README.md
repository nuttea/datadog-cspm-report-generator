# Datadog CSPM Report Generator

A production-ready web application for fetching and displaying Datadog Cloud Security Posture Management (CSPM) findings with AI-powered insights using Gemini.

## 🏗️ Architecture

**Hybrid Multi-Container Deployment on Cloud Run**

```
┌─────────────────────────────────────────────────┐
│           Cloud Run Service                     │
│                                                 │
│  ┌──────────────┐     ┌──────────────┐        │
│  │   nginx      │────▶│   backend    │        │
│  │  (port 8080) │     │  (port 3002) │        │
│  │   [MAIN]     │     │  [SIDECAR]   │        │
│  └──────────────┘     └──────────────┘        │
│         │                     │                 │
│         │              ┌──────────────┐        │
│         └─────────────▶│   datadog    │        │
│                        │  APM Agent   │        │
│                        │  [SIDECAR]   │        │
│                        └──────────────┘        │
└─────────────────────────────────────────────────┘
```

### Why Hybrid Architecture?

✅ **Single Service** - No authentication complexity  
✅ **nginx Benefits** - Static file serving, caching, compression  
✅ **Container Separation** - Independent scaling and monitoring  
✅ **Simplified CORS** - Same-origin requests (no CORS issues)  
✅ **Cost Effective** - Single Cloud Run service billing  
✅ **Full Observability** - Datadog APM, traces, metrics, and logs

## 🚀 Quick Start

### Prerequisites

- Google Cloud Project with billing enabled
- Datadog account with API and APP keys
- Gemini API key
- `gcloud` CLI installed and configured

### 1. Clone and Setup

```bash
git clone <repository-url>
cd datadog-cspm-report-generator

# Copy environment template
cp .env.example .env

# Edit .env with your credentials
# Required: DD_API_KEY, DD_APP_KEY, GEMINI_API_KEY, GCP_PROJECT_ID
```

### 2. Deploy to Cloud Run

```bash
# Make deploy script executable
chmod +x deploy-cloud-run.sh

# Deploy (builds and deploys all containers)
./deploy-cloud-run.sh
```

The script will:
1. ✅ Create/update secrets in Secret Manager
2. ✅ Build nginx and backend images via Cloud Build
3. ✅ Deploy multi-container Cloud Run service
4. ✅ Configure Datadog APM sidecar
5. ✅ Output the service URL

### 3. Access the Application

```bash
# Service URL will be displayed after deployment
https://datadog-cspm-report-generator-<hash>.run.app
```

## 🧪 Local Testing

Test the multi-container setup locally using Docker Compose:

```bash
# Make test script executable
chmod +x test-local.sh

# Run local tests
./test-local.sh
```

This simulates the Cloud Run environment with:
- nginx on http://localhost:8080
- Backend on http://localhost:3002
- Datadog agent (optional)

See [`docs/deployment/LOCAL_TESTING.md`](docs/deployment/LOCAL_TESTING.md) for details.

## 📁 Project Structure

```
.
├── README.md                   # This file
├── .env.example               # Environment variables template
│
├── Dockerfile                 # Multi-stage: nginx + backend images
├── cloudbuild.yaml           # Cloud Build configuration
├── deploy-cloud-run.sh       # Main deployment script
├── nginx.conf                # nginx configuration
├── docker-compose.yaml       # Local testing setup
├── nginx-local.conf          # nginx config for Docker Compose
├── test-local.sh             # Local testing script
│
├── server/                    # Node.js Express backend
│   ├── index.js              # Main server (with trust proxy + CORS fixes)
│   ├── validation.js         # Request validation
│   └── package.json
│
├── frontend/                  # React frontend
│   ├── src/
│   └── package.json
│
├── docs/                      # Documentation
│   ├── deployment/           # Deployment guides
│   ├── troubleshooting/      # Issue resolution
│   ├── architecture/         # Architecture docs
│   ├── alternatives/         # Other deployment options
│   ├── setup/                # Initial setup guides
│   ├── reference/            # API references
│   └── archive/              # Historical docs
│
├── alternatives/              # Alternative deployment options
│   ├── unified/              # Single container (nginx+backend in one)
│   └── separate/             # Separate services (frontend + backend)
│
└── troubleshoot-sidecar.sh   # Troubleshooting script
```

## 📚 Documentation

### Getting Started
- [Deployment Guide](docs/deployment/DEPLOYMENT_GUIDE.md) - Complete deployment walkthrough
- [Local Testing](docs/deployment/LOCAL_TESTING.md) - Test locally with Docker Compose
- [Environment Setup](docs/setup/ENV_SETUP.md) - Configure environment variables
- [Datadog RUM Setup](docs/setup/DATADOG_RUM_SETUP.md) - Configure Real User Monitoring

### Architecture & Design
- [Implementation Summary](docs/deployment/IMPLEMENTATION_SUMMARY.md) - Architecture decisions
- [Datadog Sidecar Setup](docs/deployment/DATADOG_CLOUD_RUN_SIDECAR.md) - APM configuration
- [Architecture Comparison](docs/alternatives/ARCHITECTURE_COMPARISON.md) - Compare deployment options

### Troubleshooting
- [Quick Troubleshoot](docs/troubleshooting/QUICK_TROUBLESHOOT.md) - Common issues and fixes
- [Issue Resolution](docs/troubleshooting/ISSUE_RESOLVED.md) - Trust proxy & CORS fixes
- [Debugging Guide](docs/troubleshooting/DEBUGGING_SUMMARY.md) - Debugging workflow

### Alternative Deployments
- [Unified Deployment](docs/alternatives/UNIFIED_DEPLOYMENT.md) - Single container option
- [All Deployment Options](docs/alternatives/ALL_OPTIONS.md) - Compare all approaches

## 🔧 Configuration

### Environment Variables

**Required**:
```bash
DD_API_KEY=<your-datadog-api-key>
DD_APP_KEY=<your-datadog-app-key>
GEMINI_API_KEY=<your-gemini-api-key>
GCP_PROJECT_ID=<your-gcp-project>
GCP_REGION=us-central1
SERVICE_NAME=datadog-cspm-report-generator
```

**Optional**:
```bash
DD_SITE=datadoghq.com                      # Datadog site (datadoghq.com, datadoghq.eu, etc.)
DD_ENV=production                           # Environment tag
DD_VERSION=1.0.1                            # Version tag
NODE_ENV=production                         # Node environment
LOG_LEVEL=info                              # Logging level

# Datadog RUM (Real User Monitoring) - Frontend
VITE_DD_RUM_APPLICATION_ID=<rum-app-id>    # Get from Datadog RUM settings
VITE_DD_RUM_CLIENT_TOKEN=<rum-token>       # Get from Datadog RUM settings
VITE_DD_SITE=datadoghq.com                 # Datadog site
VITE_DD_SERVICE=datadog-cspm-report-generator
VITE_DD_ENV=production
VITE_DD_VERSION=1.0.1
```

See [`.env.example`](.env.example) for complete configuration.

### Datadog Configuration

The application automatically sends telemetry to Datadog:

**Backend (APM)**:
- ✅ **APM Traces** - Request flow and timing
- ✅ **Logs** - Structured JSON logs with trace correlation
- ✅ **Metrics** - Runtime metrics (CPU, memory, GC)
- ✅ **Custom Metrics** - API calls, errors, response times

APM is configured via the Datadog sidecar container.

**Frontend (RUM)**:
- ✅ **User Sessions** - Complete user journeys
- ✅ **Page Performance** - Load times, Core Web Vitals
- ✅ **User Actions** - Clicks, navigation, interactions
- ✅ **JavaScript Errors** - Automatic error tracking
- ✅ **API Monitoring** - Frontend-to-backend request tracing
- ✅ **Session Replay** - Visual recordings of user sessions
- ✅ **User Tracking** - Automatic user identification via IAP headers (`usr.id`, `usr.name`, `usr.email`)

See [Datadog RUM Setup Guide](docs/setup/DATADOG_RUM_SETUP.md) for configuration.

**IAP User Tracking**:

When using Cloud Run with Identity-Aware Proxy (IAP), user information is automatically extracted from IAP headers and set in Datadog RUM context:

```typescript
// Automatically called on app startup
fetchAndSetRumUser(); // Sets usr.id, usr.name, usr.email in RUM
```

See [IAP User Tracking Guide](docs/setup/IAP_USER_TRACKING.md) for details.

## 🔒 Security

### Application-Level Security

- ✅ **Helmet.js** - Security headers
- ✅ **CORS** - Configurable origin validation
- ✅ **Rate Limiting** - Per-IP request limiting
- ✅ **Input Validation** - Zod schema validation
- ✅ **API Key Validation** - Required for Datadog/Gemini APIs
- ✅ **XSS Protection** - DOMPurify sanitization
- ✅ **HTTPS** - Enforced by Cloud Run

### Trust Proxy Configuration

The backend is configured to trust proxy headers from nginx:

```javascript
// server/index.js
app.set('trust proxy', true);
```

This is **required** for:
- Rate limiting by client IP
- HTTPS detection
- Proper forwarded headers

### CORS for Sidecar

CORS allows requests with no origin header (from nginx):

```javascript
// Requests from nginx (same service) have no origin
if (!origin) {
  return callback(null, true);
}
```

This is **safe** because nginx and backend are in the same Cloud Run service.

## 🐛 Troubleshooting

### Quick Diagnostics

```bash
# Run automated troubleshooting
./troubleshoot-sidecar.sh
```

### Common Issues

**Issue**: 500 Internal Server Error on API calls

**Solutions**:
1. Check trust proxy is enabled: `app.set('trust proxy', true)`
2. Check CORS allows no-origin requests
3. View backend logs: `gcloud logging read "resource.labels.service_name=SERVICE_NAME AND labels.container_name=backend-sidecar"`

See [Quick Troubleshoot Guide](docs/troubleshooting/QUICK_TROUBLESHOOT.md) for more.

### Getting Help

1. Check [Troubleshooting Docs](docs/troubleshooting/)
2. Run `./troubleshoot-sidecar.sh` for diagnostics
3. Check Cloud Run logs in GCP Console
4. Check Datadog traces for request flow

## 📊 Monitoring

### Datadog Dashboards

Access your monitoring data:

- **APM**: https://app.datadoghq.com/apm/traces - Backend traces and performance
- **RUM**: https://app.datadoghq.com/rum/sessions - Frontend user sessions and performance
- **Logs**: https://app.datadoghq.com/logs - Application logs with trace correlation
- **Infrastructure**: https://app.datadoghq.com/infrastructure - Container metrics and health

### Key Metrics

- `express.request` - HTTP request traces
- `express.router` - Route handler traces
- `nodejs.heap.size.used` - Memory usage
- `nodejs.event_loop.delay.max` - Event loop performance

## 🧹 Cleanup

To delete all deployed resources:

```bash
# Delete Cloud Run service
gcloud run services delete datadog-cspm-report-generator --region=us-central1

# Delete container images
gcloud artifacts docker images delete \
  us-central1-docker.pkg.dev/${GCP_PROJECT_ID}/datadog-cspm-generator/nginx-main

gcloud artifacts docker images delete \
  us-central1-docker.pkg.dev/${GCP_PROJECT_ID}/datadog-cspm-generator/backend-sidecar

# Delete secrets (optional)
gcloud secrets delete DD_API_KEY
gcloud secrets delete DD_APP_KEY
gcloud secrets delete GEMINI_API_KEY
```

## 🔄 Updates and Redeployment

To redeploy after code changes:

```bash
# Pull latest changes
git pull

# Redeploy
./deploy-cloud-run.sh
```

The script automatically:
- Rebuilds changed containers
- Updates secrets if values changed
- Deploys new revision
- Maintains zero-downtime deployment

## 🎯 Features

### Datadog Integration
- ✅ Fetch CSPM findings by region
- ✅ Filter by severity, rule ID, tags
- ✅ Count findings for preview
- ✅ Test API credentials

### AI Insights (Gemini)
- ✅ Generate executive summaries
- ✅ Analyze security trends
- ✅ Provide remediation recommendations
- ✅ Multi-language support

### Reporting
- ✅ Generate PDF reports with charts
- ✅ Export data as CSV/JSON
- ✅ Customizable date ranges
- ✅ Executive-level insights

### User Experience
- ✅ **User Sidebar** - Comprehensive user profile display with IAP authentication
- ✅ **User Avatar** - Clickable profile with initials in header
- ✅ **Authentication Status** - Visual indicators for IAP login status
- ✅ **Session Information** - Display user ID, email, and authentication provider
- ✅ **Modern UI** - Datadog-themed design with smooth animations

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Test locally with `./test-local.sh`
4. Submit a pull request

## 📄 License

[Your License Here]

## 🙋 Support

- **Documentation**: See [`docs/`](docs/) directory
- **Issues**: [GitHub Issues](your-repo-url/issues)
- **Troubleshooting**: Run `./troubleshoot-sidecar.sh`

---

**Built with**: Node.js, Express, React, nginx, Docker, Cloud Run, Datadog APM

**Last Updated**: November 2025

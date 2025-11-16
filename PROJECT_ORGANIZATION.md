# Project Organization Summary

This document describes the complete organization of the Datadog CSPM Report Generator project after reorganization for the hybrid/sidecar deployment architecture.

## 📁 Directory Structure

```
datadog-cspm-report-generator/
│
├── README.md                    # Main project documentation
├── QUICK_START.md              # 5-minute deployment guide
├── PROJECT_ORGANIZATION.md     # This file
├── .env.example                # Environment variables template
├── .gitignore                  # Git ignore rules
│
├── Dockerfile                   # Multi-stage: nginx + backend
├── cloudbuild.yaml             # Cloud Build configuration
├── deploy-cloud-run.sh         # Primary deployment script
├── nginx.conf                  # nginx configuration (production)
├── nginx-local.conf            # nginx configuration (local)
├── docker-compose.yaml         # Local testing with Docker Compose
├── test-local.sh               # Local testing script
├── troubleshoot-sidecar.sh     # Troubleshooting diagnostics
│
├── server/                      # Node.js Express backend
│   ├── index.js                # Main server (with trust proxy + CORS fixes)
│   ├── validation.js           # Request validation schemas
│   ├── package.json            # Backend dependencies
│   ├── package-lock.json
│   └── ...
│
├── frontend/                    # React frontend application
│   ├── src/
│   │   ├── App.jsx             # Main React component
│   │   ├── components/         # React components
│   │   ├── styles/             # CSS styles
│   │   └── ...
│   ├── public/                 # Static assets
│   ├── package.json            # Frontend dependencies
│   ├── package-lock.json
│   └── vite.config.js
│
├── docs/                        # Documentation directory
│   ├── README.md               # Documentation index
│   ├── NEXT_STEPS.md           # Future improvements
│   │
│   ├── deployment/             # Deployment guides
│   │   ├── DEPLOYMENT_GUIDE.md
│   │   ├── QUICK_DEPLOY.md
│   │   ├── LOCAL_TESTING.md
│   │   ├── IMPLEMENTATION_SUMMARY.md
│   │   ├── DATADOG_CLOUD_RUN_SIDECAR.md
│   │   ├── DEPLOYMENT_CHECKLIST.md
│   │   ├── DEPLOYMENT_SUMMARY.md
│   │   ├── ENV_VARIABLES.md
│   │   └── ...
│   │
│   ├── troubleshooting/        # Issue resolution & debugging
│   │   ├── QUICK_TROUBLESHOOT.md
│   │   ├── ISSUE_RESOLVED.md
│   │   ├── DEBUGGING_SUMMARY.md
│   │   ├── SECURITY_FIXES_COMPLETE.md
│   │   └── ...
│   │
│   ├── alternatives/           # Alternative deployment docs
│   │   ├── ARCHITECTURE_COMPARISON.md
│   │   ├── UNIFIED_DEPLOYMENT.md
│   │   ├── UNIFIED_SUMMARY.md
│   │   ├── ALL_OPTIONS.md
│   │   └── ...
│   │
│   ├── architecture/           # Architecture documentation
│   │   ├── NGINX_BACKEND_AUTH_ANALYSIS.md
│   │   ├── NGINX_BACKEND_AUTH_QUICK_REFERENCE.md
│   │   └── diagrams/
│   │
│   ├── setup/                  # Initial setup guides
│   │   ├── ENV_SETUP.md
│   │   ├── DATADOG_APM_SETUP.md
│   │   ├── QUICK_START_BACKEND.md
│   │   └── ...
│   │
│   ├── reference/              # API & reference docs
│   │   ├── DATADOG_API_REFERENCE.md
│   │   ├── DATADOG_MCP_FINDINGS.md
│   │   ├── QUALITY_QUICK_REFERENCE.md
│   │   └── ...
│   │
│   └── archive/                # Historical documents
│       ├── BACKEND_API_IMPLEMENTED.md
│       ├── CODE_ORGANIZATION_COMPLETE.md
│       └── ...
│
└── alternatives/               # Alternative deployment options
    ├── README.md               # Alternatives overview
    │
    ├── unified/                # Single container deployment
    │   ├── Dockerfile          # Single-stage build
    │   ├── cloudbuild.yaml     # Build config
    │   ├── deploy.sh           # Deploy script
    │   └── index-unified.js    # Backend serves frontend
    │
    └── separate/               # Separate services deployment
        ├── Dockerfile.frontend # nginx frontend
        └── deploy.sh           # Deploy both services
```

## 📋 File Naming Convention

### Primary Deployment (Hybrid/Sidecar)

**Before reorganization** → **After reorganization**

- `Dockerfile.sidecar` → `Dockerfile`
- `cloudbuild-sidecar.yaml` → `cloudbuild.yaml`
- `deploy-cloud-run-sidecar.sh` → `deploy-cloud-run.sh`
- `nginx-sidecar.conf` → `nginx.conf`
- `docker-compose-sidecar.yaml` → `docker-compose.yaml`
- `test-sidecar-local.sh` → `test-local.sh`
- `nginx-docker-compose.conf` → `nginx-local.conf`

### Alternative Deployments

**Unified** (moved to `alternatives/unified/`):
- `Dockerfile.unified` → `alternatives/unified/Dockerfile`
- `cloudbuild-unified.yaml` → `alternatives/unified/cloudbuild.yaml`
- `deploy-cloud-run-unified.sh` → `alternatives/unified/deploy.sh`
- `server/index-unified.js` → `alternatives/unified/index-unified.js`

**Separate** (moved to `alternatives/separate/`):
- `Dockerfile.frontend` → `alternatives/separate/Dockerfile.frontend`
- `deploy-separate.sh` → `alternatives/separate/deploy.sh` (if exists)

### Documentation

**Deployment docs** (moved to `docs/deployment/`):
- `SIDECAR_DEPLOYMENT_GUIDE.md` → `docs/deployment/DEPLOYMENT_GUIDE.md`
- `SIDECAR_IMPLEMENTATION_SUMMARY.md` → `docs/deployment/IMPLEMENTATION_SUMMARY.md`
- `LOCAL_TESTING.md` → `docs/deployment/LOCAL_TESTING.md`

**Troubleshooting** (moved to `docs/troubleshooting/`):
- `ISSUE_RESOLVED.md` → `docs/troubleshooting/ISSUE_RESOLVED.md`
- `DEBUGGING_SUMMARY.md` → `docs/troubleshooting/DEBUGGING_SUMMARY.md`
- `QUICK_TROUBLESHOOT.md` → `docs/troubleshooting/QUICK_TROUBLESHOOT.md`

**Alternatives** (moved to `docs/alternatives/`):
- `UNIFIED_DEPLOYMENT_GUIDE.md` → `docs/alternatives/UNIFIED_DEPLOYMENT.md`
- `DEPLOYMENT_ARCHITECTURE_COMPARISON.md` → `docs/alternatives/ARCHITECTURE_COMPARISON.md`
- `ALL_DEPLOYMENT_OPTIONS.md` → `docs/alternatives/ALL_OPTIONS.md`

**Architecture** (moved to `docs/architecture/`):
- `NGINX_BACKEND_AUTH_ANALYSIS.md` → `docs/architecture/NGINX_BACKEND_AUTH_ANALYSIS.md`
- `NGINX_BACKEND_AUTH_QUICK_REFERENCE.md` → `docs/architecture/NGINX_BACKEND_AUTH_QUICK_REFERENCE.md`

## 🎯 Primary Files (Root Directory)

### Deployment Files
- **`deploy-cloud-run.sh`** - Primary deployment script for hybrid architecture
- **`Dockerfile`** - Multi-stage build for nginx and backend
- **`cloudbuild.yaml`** - Cloud Build configuration
- **`nginx.conf`** - Production nginx configuration

### Local Development Files
- **`docker-compose.yaml`** - Local multi-container setup
- **`test-local.sh`** - Local testing automation
- **`nginx-local.conf`** - nginx config for Docker Compose
- **`.env.example`** - Environment variables template

### Documentation Files
- **`README.md`** - Main project documentation
- **`QUICK_START.md`** - 5-minute deployment guide
- **`PROJECT_ORGANIZATION.md`** - This file

### Utility Files
- **`troubleshoot-sidecar.sh`** - Automated diagnostics

## 📖 Documentation Organization

### By Category

| Category | Location | Purpose |
|----------|----------|---------|
| **Getting Started** | Root & `docs/setup/` | Initial setup and configuration |
| **Deployment** | `docs/deployment/` | Deployment guides and checklists |
| **Troubleshooting** | `docs/troubleshooting/` | Issue resolution and debugging |
| **Alternatives** | `docs/alternatives/` & `alternatives/` | Other deployment options |
| **Architecture** | `docs/architecture/` | Design decisions and patterns |
| **Reference** | `docs/reference/` | API docs and quick references |
| **Archive** | `docs/archive/` | Historical implementation docs |

### Key Documents

| Document | Purpose | Audience |
|----------|---------|----------|
| `README.md` | Project overview and quick start | Everyone |
| `QUICK_START.md` | 5-minute deployment | New users |
| `docs/README.md` | Documentation index | Documentation readers |
| `docs/deployment/DEPLOYMENT_GUIDE.md` | Complete deployment walkthrough | DevOps/Deployers |
| `docs/troubleshooting/QUICK_TROUBLESHOOT.md` | Common issues | Support/Users |
| `alternatives/README.md` | Alternative architectures | Architecture evaluators |

## 🔄 Deployment Options

### 1. Hybrid/Sidecar (Primary - Root Directory) ⭐

**Deploy:**
```bash
./deploy-cloud-run.sh
```

**Files:**
- `Dockerfile`
- `cloudbuild.yaml`
- `deploy-cloud-run.sh`
- `nginx.conf`

**Architecture:** nginx (main) + backend (sidecar) + datadog (sidecar)

### 2. Unified (alternatives/unified/)

**Deploy:**
```bash
cd alternatives/unified
./deploy.sh
```

**Files:**
- `alternatives/unified/Dockerfile`
- `alternatives/unified/cloudbuild.yaml`
- `alternatives/unified/deploy.sh`
- `alternatives/unified/index-unified.js`

**Architecture:** Single Node.js container

### 3. Separate Services (alternatives/separate/)

**Deploy:**
```bash
cd alternatives/separate
./deploy.sh
```

**Files:**
- `alternatives/separate/Dockerfile.frontend`
- `alternatives/separate/deploy.sh`

**Architecture:** Frontend service + Backend service

## 🧪 Testing

### Local Testing (Primary)

```bash
./test-local.sh
```

Starts Docker Compose with:
- nginx on port 8080
- Backend on port 3002
- Datadog agent (optional)

### Troubleshooting

```bash
./troubleshoot-sidecar.sh
```

Runs automated diagnostics:
- Service status
- Container logs
- Health checks
- Connectivity tests

## 📊 Quick Reference

### Common Commands

```bash
# Deploy primary (hybrid)
./deploy-cloud-run.sh

# Test locally
./test-local.sh

# Troubleshoot
./troubleshoot-sidecar.sh

# Deploy unified alternative
cd alternatives/unified && ./deploy.sh

# View logs
gcloud logging read "resource.labels.service_name=datadog-cspm-report-generator" --limit=50

# Get service URL
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 --format='value(status.url)'
```

### Key Directories

```bash
docs/                   # All documentation
docs/deployment/        # Deployment guides
docs/troubleshooting/   # Issue resolution
alternatives/           # Alternative deployment options
server/                 # Backend code
frontend/               # Frontend code
```

## 🎯 Design Decisions

### Why Hybrid/Sidecar as Primary?

1. **Production Ready** - Best balance of features and complexity
2. **nginx Benefits** - Caching, compression, static file serving
3. **Container Separation** - Independent monitoring and scaling
4. **Single Service** - No authentication complexity
5. **Cost Effective** - One Cloud Run service
6. **Simple CORS** - Same-origin requests

### Why Move Alternatives to Subdirectory?

1. **Clarity** - Root directory shows primary approach
2. **Organization** - Related files grouped together
3. **Discoverability** - Easy to find and compare options
4. **Maintainability** - Separate documentation and code

### Why Reorganize Documentation?

1. **Findability** - Logical categorization
2. **Scalability** - Room for growth
3. **Maintenance** - Historical docs archived
4. **Navigation** - Clear index and structure

## ✅ Verification Checklist

After reorganization:

- [x] Primary deployment files in root (no `-sidecar` suffix)
- [x] Alternative deployments in `alternatives/` directory
- [x] Documentation organized by category in `docs/`
- [x] Root directory clean (only essential files)
- [x] README.md focuses on hybrid deployment
- [x] QUICK_START.md for fast onboarding
- [x] Documentation index created (`docs/README.md`)
- [x] Alternatives overview created (`alternatives/README.md`)
- [x] Historical docs archived in `docs/archive/`
- [x] Deploy scripts reference correct file names
- [x] All documentation links updated

## 🔄 Migration from Old Structure

If you have an existing deployment:

1. **No changes needed** - File renames don't affect deployed services
2. **Redeploy** - Use `./deploy-cloud-run.sh` (new script name)
3. **Update bookmarks** - Documentation moved to `docs/` directory
4. **Check scripts** - Local scripts renamed (see naming convention above)

## 📝 Next Steps

1. **Deploy** - Use `./deploy-cloud-run.sh`
2. **Test** - Use `./test-local.sh`
3. **Read Docs** - Start with `docs/README.md`
4. **Troubleshoot** - Use `./troubleshoot-sidecar.sh` if needed
5. **Explore Alternatives** - Check `alternatives/README.md`

---

**Questions?** Check the [documentation index](docs/README.md) or [main README](README.md).

**Last Updated**: November 2025 - After hybrid/sidecar organization



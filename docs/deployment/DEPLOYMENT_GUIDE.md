# Sidecar Deployment Guide - Hybrid Architecture

## Overview

This guide explains the **sidecar architecture** deployment option, which combines the benefits of both unified and separate architectures. It runs **three containers in a single Cloud Run service**:

1. **Main Container**: nginx (frontend + proxy)
2. **Sidecar 1**: Node.js backend (API)
3. **Sidecar 2**: Datadog serverless-init (monitoring)

## 🏗️ Architecture

```
┌────────────────────────────────────────────────────────────┐
│         Single Cloud Run Service                          │
│                                                            │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  Main Container: nginx (Port 8080)                   │ │
│  │  ├─ Serves static files from /usr/share/nginx/html  │ │
│  │  └─ Proxies /api/* to localhost:3002                │ │
│  └──────────────────────────────────────────────────────┘ │
│                          │                                 │
│                          │ localhost:3002                  │
│                          ▼                                 │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  Sidecar 1: Node.js Backend (Port 3002)             │ │
│  │  ├─ API endpoints: /api/findings, /api/test-keys    │ │
│  │  ├─ Security: Rate limiting, validation             │ │
│  │  └─ Sends traces to localhost:8126                  │ │
│  └──────────────────────────────────────────────────────┘ │
│                          │                                 │
│                          │ localhost:8126 (APM)            │
│                          ▼                                 │
│  ┌──────────────────────────────────────────────────────┐ │
│  │  Sidecar 2: Datadog serverless-init (Port 8126)     │ │
│  │  ├─ Collects APM traces                             │ │
│  │  ├─ Collects metrics (DogStatsD port 8125)          │ │
│  │  └─ Sends data to Datadog                           │ │
│  └──────────────────────────────────────────────────────┘ │
│                                                            │
│  Total Resources: 1.75 CPU / 1.25 GB memory               │
└────────────────────────────────────────────────────────────┘
                             │
                             │ API Calls
                             ▼
                    ┌─────────────────┐
                    │   Datadog API   │
                    └─────────────────┘
```

## 🎯 Why Sidecar Architecture?

### Benefits ✅

| Benefit | Description |
|---------|-------------|
| **Separation of Concerns** | nginx and backend in separate containers |
| **No Auth Issues** | All containers in same service = localhost communication |
| **No CORS Issues** | Same origin for external requests |
| **Independent Resources** | Each container has its own CPU/memory allocation |
| **Battle-tested nginx** | Use standard nginx for static files and proxying |
| **Backend Flexibility** | Can update backend independently |
| **Full Observability** | Datadog sidecar provides complete APM |
| **Lower Costs** | Single service = cheaper than 2 separate services |

### Comparison with Other Options

| Aspect | Sidecar (Hybrid) | Unified | Separate Services |
|--------|------------------|---------|-------------------|
| **Separation** | ✅ Yes (containers) | ❌ No | ✅ Yes (services) |
| **Auth Complexity** | ✅ None (localhost) | ✅ None | ⚠️ High |
| **CORS Setup** | ✅ None needed | ✅ None needed | ⚠️ Required |
| **Cost** | ✅ Low | ✅ Lowest | ⚠️ High |
| **Deployment** | ⚠️ Medium | ✅ Simple | ⚠️ Complex |
| **Resource Allocation** | ✅ Per container | ⚠️ Shared | ✅ Per service |
| **nginx Benefits** | ✅ Yes | ❌ No | ✅ Yes |
| **Services to Manage** | 1 | 1 | 2 |

## 🚀 Quick Start

### 1. Prerequisites

- Google Cloud SDK installed
- Docker installed (optional)
- Node.js 20+ installed
- Project with billing enabled

### 2. Set Environment Variables

```bash
export GCP_PROJECT_ID="your-project-id"
export GCP_REGION="us-central1"
export DD_API_KEY="your-datadog-api-key"
export DD_APP_KEY="your-datadog-app-key"
export GEMINI_API_KEY="your-gemini-api-key"
```

### 3. Deploy

```bash
./deploy-cloud-run-sidecar.sh
```

### 4. Access Your Application

```
https://datadog-cspm-report-generator-XXXXXX.us-central1.run.app
```

## 📝 File Structure

### New Files for Sidecar Deployment

```
project/
├── Dockerfile.sidecar              # Multi-stage: nginx + backend images
├── nginx-sidecar.conf              # nginx config for localhost:3002 proxy
├── cloudbuild-sidecar.yaml         # Builds both images
├── deploy-cloud-run-sidecar.sh     # Deployment script
└── SIDECAR_DEPLOYMENT_GUIDE.md     # This file
```

### How It Works

1. **Dockerfile.sidecar**: Multi-stage build
   - Stage 1: Build frontend (npm run build)
   - Stage 2: Create nginx image with built frontend
   - Stage 3: Create backend image with Node.js server

2. **nginx-sidecar.conf**: 
   - Serves static files from nginx
   - Proxies `/api/*` to `localhost:3002` (backend sidecar)
   - Health checks both nginx and backend

3. **Cloud Run YAML**:
   - Main container: nginx (port 8080)
   - Sidecar 1: Backend (port 3002)
   - Sidecar 2: Datadog (port 8126 for APM, 8125 for metrics)
   - Container dependencies ensure backend starts before nginx

## 🔧 Container Details

### Main Container: nginx

```yaml
Resources:
  CPU: 500m
  Memory: 256Mi

Ports:
  - 8080 (HTTP)

Purpose:
  - Serve static frontend files
  - Proxy /api/* to backend sidecar
  - Health check aggregation
```

### Sidecar 1: Node.js Backend

```yaml
Resources:
  CPU: 1000m (1 full CPU)
  Memory: 768Mi

Ports:
  - 3002 (HTTP API)

Purpose:
  - Handle API requests
  - Rate limiting, validation
  - Send traces to Datadog sidecar
```

### Sidecar 2: Datadog serverless-init

```yaml
Resources:
  CPU: 250m
  Memory: 256Mi

Ports:
  - 8126 (APM traces)
  - 8125 (DogStatsD metrics)

Purpose:
  - Collect APM traces from backend
  - Collect runtime metrics
  - Forward to Datadog
```

**Total Resources**: 1.75 CPU / 1.25 GB memory

## 🔄 Request Flow

### Static File Request

```
User Request (GET /)
        │
        ▼
┌──────────────────┐
│  nginx (8080)    │
│  Serve static    │
│  index.html      │
└────────┬─────────┘
         │
         ▼
    User Browser
```

### API Request

```
User Request (POST /api/findings)
        │
        ▼
┌──────────────────┐
│  nginx (8080)    │
│  location /api/  │
│  proxy_pass      │
│  localhost:3002  │
└────────┬─────────┘
         │
         │ localhost communication
         │ (no network overhead!)
         ▼
┌──────────────────┐
│  Backend (3002)  │
│  Rate limit      │
│  Validation      │
│  Process request │
└────────┬─────────┘
         │
         │ Send trace
         ▼
┌──────────────────┐
│  Datadog (8126)  │
│  Collect trace   │
│  Send to DD      │
└──────────────────┘
         │
         ▼
    Datadog API
         │
         ▼
    Response to User
```

## 🔒 Security

All security features from the backend are maintained:

### Security Layers

1. ✅ **HTTPS/TLS** - Cloud Run enforces HTTPS
2. ✅ **nginx Security Headers** - X-Frame-Options, CSP, etc.
3. ✅ **Rate Limiting** - Backend enforces 50 req/15min
4. ✅ **Request Validation** - Zod schema validation
5. ✅ **API Key Protection** - Stored in Secret Manager
6. ✅ **Input Sanitization** - Body size limits, validation
7. ✅ **No CORS needed** - Same origin for external requests

### Additional Benefits

- **Container Isolation**: Each container runs in its own namespace
- **Resource Limits**: Each container has CPU/memory limits
- **Health Checks**: Independent health checks per container

## 💰 Cost Comparison

### Sidecar Architecture Costs

```
Single Service with 3 containers:
- nginx: 500m CPU / 256Mi memory
- Backend: 1000m CPU / 768Mi memory
- Datadog: 250m CPU / 256Mi memory
Total: 1.75 CPU / 1.25 GB memory

Monthly Costs (estimated):
- Low traffic (1K requests): $8-12
- Medium traffic (10K requests): $18-22
- High traffic (100K requests): $28-32
```

### Comparison

| Architecture | Low | Medium | High |
|--------------|-----|--------|------|
| **Sidecar** | $8-12 | $18-22 | $28-32 |
| **Unified** | $5-10 | $15-20 | $25-30 |
| **Separate** | $10-20 | $25-35 | $40-50 |

**Sidecar is ~20-30% more expensive than unified but ~30-40% cheaper than separate!**

## 🧪 Testing

### Health Check Endpoints

```bash
SERVICE_URL="https://your-service-url.run.app"

# Test nginx + backend health (aggregated)
curl $SERVICE_URL/health

# Test backend health directly
curl $SERVICE_URL/backend-health
```

### API Testing

```bash
# Test API keys
curl -X POST $SERVICE_URL/api/test-keys \
  -H "Content-Type: application/json" \
  -d '{
    "apiKey": "your-api-key",
    "appKey": "your-app-key",
    "region": "US1"
  }'

# Fetch findings count
curl -X POST $SERVICE_URL/api/findings/count \
  -H "Content-Type: application/json" \
  -d '{
    "apiKey": "your-api-key",
    "appKey": "your-app-key",
    "region": "US1"
  }'
```

### Container Status

```bash
# Describe service
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format=yaml

# Check container status
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='value(status.conditions)'
```

### Logs

```bash
# View all logs
gcloud logging read "resource.type=cloud_run_revision AND \
  resource.labels.service_name=datadog-cspm-report-generator" \
  --limit=50

# Filter by container
gcloud logging read "resource.type=cloud_run_revision AND \
  resource.labels.service_name=datadog-cspm-report-generator AND \
  labels.\"run.googleapis.com/container_name\"=backend-sidecar" \
  --limit=20
```

## 🎯 When to Use Sidecar Architecture

### ✅ Use Sidecar When:

1. **You want nginx benefits** - Caching, static file serving, proven reliability
2. **You want separation** - Frontend and backend in separate containers
3. **You want lower costs** - Than running 2 separate Cloud Run services
4. **You want flexibility** - Update backend without touching frontend
5. **You want observability** - Full Datadog APM with dedicated sidecar
6. **You have existing nginx config** - Easy to port existing configuration

### ⚠️ Don't Use Sidecar When:

1. **You want simplicity** - Unified deployment is simpler
2. **You want lowest costs** - Unified is ~20-30% cheaper
3. **You don't need nginx** - Unified Node.js server is sufficient
4. **You need independent scaling** - Use separate services instead

## 🔄 Migration Paths

### From Separate Services → Sidecar

**Easy!** Reuse your existing nginx config and backend code:

```bash
# 1. Copy your nginx.conf to nginx-sidecar.conf
# 2. Update backend URL to localhost:3002
# 3. Deploy
./deploy-cloud-run-sidecar.sh

# 4. Delete old services (after verification)
gcloud run services delete datadog-cspm-report-generator-api --region=us-central1
```

### From Unified → Sidecar

**Moderate:** Split the unified server:

```bash
# Already have separate nginx and backend code
# Just need to deploy with sidecar script
./deploy-cloud-run-sidecar.sh
```

### From Sidecar → Unified

**Easy:** Already have working backend:

```bash
./deploy-cloud-run-unified.sh
```

## 🐛 Troubleshooting

### Issue: "Backend container not starting"

**Check logs**:
```bash
gcloud logging read "resource.labels.service_name=datadog-cspm-report-generator AND \
  labels.\"run.googleapis.com/container_name\"=backend-sidecar" \
  --limit=20
```

**Verify environment variables**:
```bash
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='value(spec.template.spec.containers[1].env)'
```

### Issue: "502 Bad Gateway"

**Cause**: nginx can't reach backend on localhost:3002

**Solution**: Check container dependencies:
```bash
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='value(spec.template.metadata.annotations)'
```

Should show: `run.googleapis.com/container-dependencies`

### Issue: "High memory usage"

**Cause**: Three containers use more memory than unified

**Solution**: Adjust resource limits in deployment script:
- Reduce nginx memory: 256Mi → 128Mi
- Reduce Datadog memory: 256Mi → 128Mi

### Issue: "Slow startup time"

**Cause**: Multiple containers need to start and connect

**Solution**: Increase startup probe timeouts:
```yaml
startupProbe:
  initialDelaySeconds: 15  # Increase from 10
  failureThreshold: 10     # Increase from 5
```

## 📊 Performance Considerations

### Startup Time

```
Sidecar: ~15-20 seconds
├─ Datadog sidecar: ~5s
├─ Backend: ~5-7s
└─ nginx: ~3-5s (waits for dependencies)

Unified: ~10-15 seconds
└─ Single container: ~10-15s

Separate: ~20-30 seconds
├─ Backend service: ~10-15s
└─ Frontend service: ~10-15s
```

### Request Latency

- **nginx → backend**: ~1-2ms (localhost)
- **backend → Datadog**: ~1ms (localhost)
- **Total overhead**: ~2-3ms (negligible!)

### Resource Efficiency

- **Sidecar**: 1.75 CPU / 1.25 GB (good efficiency)
- **Unified**: 1.0 CPU / 1.0 GB (best efficiency)
- **Separate**: 2.0 CPU / 768 MB (lower efficiency, 2 services)

## 📚 Additional Resources

- [Cloud Run Multi-Container](https://cloud.google.com/run/docs/deploying#sidecars)
- [Cloud Run Container Dependencies](https://cloud.google.com/run/docs/configuring/containers#configure-dependencies)
- [Datadog Serverless Init](https://docs.datadoghq.com/serverless/libraries_integrations/extension/)
- [nginx Reverse Proxy](https://docs.nginx.com/nginx/admin-guide/web-server/reverse-proxy/)

## 🎯 Summary

**Sidecar architecture** is a **hybrid approach** that combines the benefits of both unified and separate deployments:

### Pros ✅
- Separation of concerns (nginx vs backend)
- No authentication complexity (localhost)
- Lower costs than separate services
- nginx benefits (caching, battle-tested)
- Independent resource allocation
- Full Datadog observability

### Cons ⚠️
- ~20-30% more expensive than unified
- More complex deployment than unified
- Higher resource usage (3 containers)
- Slightly slower startup

### Recommendation

Use **sidecar architecture** when:
- ✅ You want nginx benefits but don't want separate services
- ✅ You need container-level separation
- ✅ You want flexibility to update backend independently
- ✅ Cost is not the primary concern

**Deploy now**:
```bash
./deploy-cloud-run-sidecar.sh
```

## 🤝 Choosing Between Options

| Your Priority | Best Option |
|--------------|-------------|
| **Lowest cost** | Unified |
| **Simplicity** | Unified |
| **nginx benefits** | Sidecar |
| **Separation** | Sidecar |
| **Independent scaling** | Separate Services |
| **Existing nginx config** | Sidecar |
| **Team separation** | Separate Services |

**Still not sure?** See [Deployment Architecture Comparison](./DEPLOYMENT_ARCHITECTURE_COMPARISON.md)


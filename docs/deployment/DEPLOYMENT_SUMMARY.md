# Cloud Run Deployment - Summary

**Status:** ✅ Ready for Deployment  
**Date:** November 15, 2025  
**Target:** Google Cloud Run with Application Load Balancer

## What's Been Configured

### 1. ✅ Deployment Script Updated

**File:** `deploy-cloud-run.sh`

**Changes:**
- Service names updated to match your requirements:
  - Frontend: `datadog-cspm-report-generator`
  - Backend: `datadog-cspm-report-generator-api`
- Domain configuration: `platform-engineering-demo.dev`
- Public URLs configured for ALB:
  - Frontend: `https://datadog-cspm-report-generator.platform-engineering-demo.dev`
  - Backend: `https://datadog-cspm-report-generator-api.platform-engineering-demo.dev`
- CORS automatically configured with public frontend URL
- Environment variables properly set for production

### 2. ✅ Nginx Configuration

**File:** `nginx.conf`

**Configuration:**
- Listening on port 8080 (Cloud Run standard)
- Health check endpoint at `/health`
- SPA routing support
- Gzip compression enabled
- Security headers configured
- Static asset caching

### 3. ✅ Dockerfiles

**Backend:** `Dockerfile.backend`
- Node.js 20-slim
- Production dependencies only
- Health check configured
- Port 8080 exposed

**Frontend:** `Dockerfile.frontend`
- Multi-stage build (Node.js + Nginx)
- Vite build with backend URL baked in
- Nginx serving static files
- Port 8080 exposed

### 4. ✅ Documentation Created

**New Files:**
1. `docs/deployment/CLOUD_RUN_ALB_DEPLOYMENT.md`
   - Complete deployment guide with ALB setup
   - Step-by-step instructions for:
     - Backend and frontend services
     - Serverless NEG configuration
     - SSL certificate setup
     - DNS configuration
     - Monitoring and logging
   - Troubleshooting section
   - Cost optimization tips

2. `docs/deployment/QUICK_DEPLOY.md`
   - Fast-track deployment guide
   - All commands in one place
   - 15-20 minute deployment time
   - Minimal explanation, maximum efficiency

3. `docs/deployment/README.md`
   - Deployment documentation index
   - Architecture diagrams
   - Environment variables reference
   - Security considerations
   - Monitoring setup
   - CI/CD examples

4. `README.md` (Updated)
   - Added deployment section
   - Service configuration table
   - Load balancer architecture diagram
   - Links to deployment documentation

## Environment Variables

### Required for Deployment

```bash
export GCP_PROJECT_ID="your-gcp-project-id"
export GCP_REGION="us-central1"  # or your preferred region
export DOMAIN_BASE="platform-engineering-demo.dev"
```

### Secrets in Google Secret Manager

The following secrets must be created before deployment:

```bash
DD_API_KEY          # Datadog API key
DD_APP_KEY          # Datadog Application key
GEMINI_API_KEY      # Google Gemini API key
```

### Service Environment Variables

**Backend Service:**
- `NODE_ENV=production`
- `FRONTEND_URL=https://datadog-cspm-report-generator.platform-engineering-demo.dev`
- `DD_API_KEY` (from Secret Manager)
- `DD_APP_KEY` (from Secret Manager)
- `GEMINI_API_KEY` (from Secret Manager)

**Frontend Service:**
- `VITE_BACKEND_URL=https://datadog-cspm-report-generator-api.platform-engineering-demo.dev` (build-time)

## Deployment Steps

### Quick Start (15-20 minutes)

```bash
# 1. Set environment variables
export GCP_PROJECT_ID="your-project-id"
export GCP_REGION="us-central1"
export DOMAIN_BASE="platform-engineering-demo.dev"

# 2. Create secrets (if not already created)
echo -n "YOUR_DD_API_KEY" | gcloud secrets create DD_API_KEY --data-file=-
echo -n "YOUR_DD_APP_KEY" | gcloud secrets create DD_APP_KEY --data-file=-
echo -n "YOUR_GEMINI_KEY" | gcloud secrets create GEMINI_API_KEY --data-file=-

# 3. Grant secret access
PROJECT_NUMBER=$(gcloud projects describe $GCP_PROJECT_ID --format='value(projectNumber)')
for SECRET in DD_API_KEY DD_APP_KEY GEMINI_API_KEY; do
  gcloud secrets add-iam-policy-binding $SECRET \
    --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
    --role="roles/secretmanager.secretAccessor"
done

# 4. Deploy services
chmod +x deploy-cloud-run.sh
./deploy-cloud-run.sh

# 5. Configure ALB (see docs/deployment/CLOUD_RUN_ALB_DEPLOYMENT.md)
# 6. Configure DNS
# 7. Verify deployment
```

## Service URLs

### Cloud Run Internal URLs
After deployment, Cloud Run will provide internal URLs like:
- Backend: `https://datadog-cspm-report-generator-api-<random>.run.app`
- Frontend: `https://datadog-cspm-report-generator-<random>.run.app`

### Public URLs (via ALB)
Once ALB is configured with your custom domain:
- **Frontend:** `https://datadog-cspm-report-generator.platform-engineering-demo.dev`
- **Backend API:** `https://datadog-cspm-report-generator-api.platform-engineering-demo.dev`

## Load Balancer Configuration

### Serverless NEGs
1. Create NEG for backend service: `datadog-cspm-backend-neg`
2. Create NEG for frontend service: `datadog-cspm-frontend-neg`

### Backend Services
1. Backend service: `datadog-cspm-backend-service`
2. Frontend service: `datadog-cspm-frontend-service`

### URL Map
- URL map: `datadog-cspm-url-map`
- Path matchers for both services
- Host rules for subdomain routing

### SSL Certificate
- Managed certificate: `datadog-cspm-cert`
- Domains:
  - `datadog-cspm-report-generator.platform-engineering-demo.dev`
  - `datadog-cspm-report-generator-api.platform-engineering-demo.dev`

### Static IP
- Reserved IP: `datadog-cspm-ip`
- Used in DNS A records

## Health Checks

Both services expose health check endpoints:

```bash
# Frontend
curl https://datadog-cspm-report-generator.platform-engineering-demo.dev/health
# Expected: "healthy"

# Backend
curl https://datadog-cspm-report-generator-api.platform-engineering-demo.dev/health
# Expected: {"status":"healthy","timestamp":"..."}
```

## Monitoring

### View Logs

```bash
# Backend logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator-api" --limit 50

# Frontend logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator" --limit 50
```

### Uptime Checks

```bash
gcloud monitoring uptime create datadog-cspm-frontend-check \
  --resource-type=uptime-url \
  --host=datadog-cspm-report-generator.platform-engineering-demo.dev \
  --path=/health

gcloud monitoring uptime create datadog-cspm-backend-check \
  --resource-type=uptime-url \
  --host=datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --path=/health
```

## Security Features

### ✅ Implemented
1. **API Keys Protected:** All keys in Google Secret Manager
2. **CORS Configured:** Strict origin validation
3. **SSL/TLS:** Managed certificates with auto-renewal
4. **IAM Permissions:** Service accounts with minimal access
5. **Input Validation:** Request validation in backend
6. **XSS Protection:** DOMPurify sanitization
7. **Error Handling:** Comprehensive error boundaries

## Cost Optimization

### Current Configuration
- **Min instances:** 0 (scales to zero)
- **Max instances:** 10 per service
- **Memory:** 256Mi (frontend), 512Mi (backend)
- **CPU:** 1 per service
- **Concurrency:** Default (80 requests per instance)

### Estimated Monthly Cost (Low Traffic)
- Cloud Run: $0-10 (with generous free tier)
- Load Balancer: $18-20 (forwarding rules)
- Cloud Build: $0-5 (minimal builds)
- Secret Manager: <$1
- **Total:** ~$20-35/month for low-traffic production use

## Next Steps

### For First Deployment
1. ✅ Review this summary
2. ✅ Set environment variables
3. ✅ Create secrets in Secret Manager
4. ✅ Run `deploy-cloud-run.sh`
5. ⏳ Configure ALB (see [ALB guide](./CLOUD_RUN_ALB_DEPLOYMENT.md))
6. ⏳ Configure DNS A records
7. ⏳ Wait for SSL certificate (15-60 mins)
8. ⏳ Test endpoints
9. ⏳ Set up monitoring

### For Updates
```bash
# Update backend
gcloud run deploy datadog-cspm-report-generator-api \
  --source . \
  --dockerfile Dockerfile.backend \
  --region=$GCP_REGION

# Update frontend
gcloud run deploy datadog-cspm-report-generator \
  --source . \
  --dockerfile Dockerfile.frontend \
  --build-arg VITE_BACKEND_URL=https://datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --region=$GCP_REGION
```

## Documentation Links

- 📘 **[Full Deployment Guide](./CLOUD_RUN_ALB_DEPLOYMENT.md)** - Complete step-by-step instructions
- 🚀 **[Quick Deploy Guide](./QUICK_DEPLOY.md)** - Fast track deployment
- 📋 **[Deployment Index](./README.md)** - All deployment documentation
- 🔐 **[Security Fixes](../../SECURITY_FIXES_COMPLETE.md)** - Security improvements
- 📖 **[Main README](../../README.md)** - Project overview

## Support

For deployment issues:
1. Check [Troubleshooting Guide](./CLOUD_RUN_ALB_DEPLOYMENT.md#troubleshooting)
2. Review Cloud Logging
3. Verify Secret Manager access
4. Check ALB configuration
5. Contact platform engineering team

---

**Deployment Status:** ✅ Ready  
**Last Updated:** November 15, 2025  
**Version:** 1.0.0


# Google Cloud Run Deployment Guide

Complete guide for deploying the Datadog CSPM Report Generator to Google Cloud Run.

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Quick Deployment](#quick-deployment)
3. [Manual Deployment](#manual-deployment)
4. [Environment Configuration](#environment-configuration)
5. [Architecture](#architecture)
6. [Monitoring](#monitoring)
7. [Troubleshooting](#troubleshooting)
8. [Cost Optimization](#cost-optimization)

---

## Prerequisites

### Required Tools

1. **Google Cloud SDK (gcloud)**
   ```bash
   # Install gcloud CLI
   # macOS
   brew install google-cloud-sdk
   
   # Or download from: https://cloud.google.com/sdk/docs/install
   ```

2. **Docker** (for local testing)
   ```bash
   # macOS
   brew install docker
   ```

3. **GCP Project**
   - Create a project at: https://console.cloud.google.com
   - Enable billing
   - Note your project ID

### Required API Keys

Before deploying, prepare these API keys:

| Key | Description | Get From |
|-----|-------------|----------|
| `DD_API_KEY` | Datadog API Key | https://app.datadoghq.com/organization-settings/api-keys |
| `DD_APP_KEY` | Datadog Application Key | https://app.datadoghq.com/organization-settings/application-keys |
| `GEMINI_API_KEY` | Google Gemini API Key | https://aistudio.google.com/app/apikey |

---

## Quick Deployment

### Automated Deployment Script

The easiest way to deploy:

```bash
# 1. Set your GCP project ID
export GCP_PROJECT_ID="your-project-id"
export GCP_REGION="us-central1"  # Optional, defaults to us-central1

# 2. Authenticate with GCP
gcloud auth login
gcloud auth application-default login

# 3. Run deployment script
./deploy-cloud-run.sh
```

**The script will:**
- ✅ Enable required GCP APIs
- ✅ Build and deploy backend service
- ✅ Build and deploy frontend service
- ✅ Configure CORS automatically
- ✅ Output service URLs

**Deployment time:** 5-10 minutes

---

## Manual Deployment

If you prefer step-by-step control:

### Step 1: Setup GCP Project

```bash
# Set project
export PROJECT_ID="your-project-id"
export REGION="us-central1"
gcloud config set project $PROJECT_ID

# Enable required APIs
gcloud services enable \
    cloudbuild.googleapis.com \
    run.googleapis.com \
    containerregistry.googleapis.com \
    secretmanager.googleapis.com
```

### Step 2: Create Secrets in Secret Manager

```bash
# Create secrets (you'll be prompted to enter the values)
echo -n "your_dd_api_key" | gcloud secrets create DD_API_KEY --data-file=-
echo -n "your_dd_app_key" | gcloud secrets create DD_APP_KEY --data-file=-
echo -n "your_gemini_key" | gcloud secrets create GEMINI_API_KEY --data-file=-

# Grant Cloud Run access to secrets
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')
SERVICE_ACCOUNT="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

gcloud secrets add-iam-policy-binding DD_API_KEY \
    --member="serviceAccount:${SERVICE_ACCOUNT}" \
    --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding DD_APP_KEY \
    --member="serviceAccount:${SERVICE_ACCOUNT}" \
    --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
    --member="serviceAccount:${SERVICE_ACCOUNT}" \
    --role="roles/secretmanager.secretAccessor"
```

### Step 3: Deploy Backend Service

```bash
# Build and deploy backend
gcloud run deploy datadog-cspm-backend \
    --source . \
    --dockerfile Dockerfile.backend \
    --platform managed \
    --region $REGION \
    --allow-unauthenticated \
    --set-env-vars="NODE_ENV=production" \
    --set-secrets="DD_API_KEY=DD_API_KEY:latest,DD_APP_KEY=DD_APP_KEY:latest,GEMINI_API_KEY=GEMINI_API_KEY:latest" \
    --memory 512Mi \
    --cpu 1 \
    --min-instances 0 \
    --max-instances 10 \
    --timeout 300 \
    --port 8080

# Get backend URL
BACKEND_URL=$(gcloud run services describe datadog-cspm-backend \
    --platform managed \
    --region $REGION \
    --format 'value(status.url)')

echo "Backend URL: $BACKEND_URL"
```

### Step 4: Deploy Frontend Service

```bash
# Build and deploy frontend with backend URL
gcloud run deploy datadog-cspm-frontend \
    --source . \
    --dockerfile Dockerfile.frontend \
    --build-arg VITE_BACKEND_URL=$BACKEND_URL \
    --platform managed \
    --region $REGION \
    --allow-unauthenticated \
    --memory 256Mi \
    --cpu 1 \
    --min-instances 0 \
    --max-instances 10 \
    --port 8080

# Get frontend URL
FRONTEND_URL=$(gcloud run services describe datadog-cspm-frontend \
    --platform managed \
    --region $REGION \
    --format 'value(status.url)')

echo "Frontend URL: $FRONTEND_URL"
```

### Step 5: Update Backend CORS

```bash
# Update backend to allow frontend origin
gcloud run services update datadog-cspm-backend \
    --region $REGION \
    --set-env-vars="FRONTEND_URL=$FRONTEND_URL"
```

### Step 6: Test Deployment

```bash
# Test backend health
curl "${BACKEND_URL}/health"

# Open frontend in browser
echo "Open: $FRONTEND_URL"
```

---

## Environment Configuration

### Local Development

For local development, use:

```bash
# Frontend automatically uses
VITE_BACKEND_URL=http://localhost:3002  # (or not set)

# Backend uses
PORT=3002
FRONTEND_URL=http://localhost:3001
```

### Cloud Run Production

```bash
# Frontend (baked into build)
VITE_BACKEND_URL=https://datadog-cspm-backend-xxx-uc.a.run.app

# Backend (runtime environment variables)
PORT=8080  # Set by Cloud Run automatically
FRONTEND_URL=https://datadog-cspm-frontend-xxx-uc.a.run.app
NODE_ENV=production
DD_API_KEY=<from Secret Manager>
DD_APP_KEY=<from Secret Manager>
GEMINI_API_KEY=<from Secret Manager>
```

---

## Architecture

### Cloud Run Services

```
┌─────────────────────────────────────────────────────────┐
│                    Internet                              │
└──────────────────────┬──────────────────────────────────┘
                       │
        ┌──────────────┴──────────────┐
        │                             │
        ▼                             ▼
┌───────────────────┐         ┌──────────────────┐
│  Frontend Service │         │  Backend Service │
│  (Cloud Run)      │────────▶│  (Cloud Run)     │
├───────────────────┤         ├──────────────────┤
│ - Static files    │         │ - API proxy      │
│ - Nginx           │         │ - Node.js/Express│
│ - Port 8080       │         │ - Port 8080      │
│ - Auto-scale 0-10 │         │ - Auto-scale 0-10│
└───────────────────┘         └──────────┬───────┘
                                         │
                    ┌────────────────────┼────────────────┐
                    ▼                    ▼                ▼
            ┌──────────────┐    ┌──────────────┐  ┌────────────┐
            │ Secret       │    │ Datadog API  │  │ Gemini API │
            │ Manager      │    │              │  │            │
            └──────────────┘    └──────────────┘  └────────────┘
```

### Key Features

- **Auto-scaling:** Scales to 0 when idle (no cost!)
- **HTTPS:** Automatic SSL/TLS certificates
- **Global CDN:** Low latency worldwide
- **Secrets:** Secure key storage with Secret Manager
- **Monitoring:** Built-in Cloud Logging and Monitoring

---

## Monitoring

### View Logs

```bash
# Backend logs
gcloud run logs read datadog-cspm-backend --region $REGION --limit 50

# Frontend logs
gcloud run logs read datadog-cspm-frontend --region $REGION --limit 50

# Stream logs in real-time
gcloud run logs tail datadog-cspm-backend --region $REGION
```

### Metrics Dashboard

View metrics in Cloud Console:
```
https://console.cloud.google.com/run?project=YOUR_PROJECT_ID
```

**Key metrics to monitor:**
- Request count
- Request latency
- Instance count
- Error rate
- CPU/Memory utilization

### Alerts

Set up alerts for:
- High error rates (> 1%)
- High latency (> 5s)
- Failed deployments

---

## Troubleshooting

### Common Issues

#### 1. Build Fails

**Error:** `ERROR: failed to solve: failed to fetch`

**Solution:**
```bash
# Check Dockerfile syntax
docker build -f Dockerfile.backend .

# Check if all files exist
ls server/index.js
```

#### 2. Backend Returns 500

**Error:** Backend service crashes or returns errors

**Solution:**
```bash
# Check logs
gcloud run logs read datadog-cspm-backend --region $REGION --limit 50

# Common issues:
# - Missing secrets
# - Invalid API keys
# - CORS misconfiguration
```

#### 3. Frontend Can't Connect to Backend

**Error:** CORS errors or "Failed to fetch"

**Solutions:**
1. **Check BACKEND_URL in frontend:**
   ```bash
   # View frontend build args
   gcloud run services describe datadog-cspm-frontend --region $REGION
   ```

2. **Update CORS on backend:**
   ```bash
   gcloud run services update datadog-cspm-backend \
       --region $REGION \
       --set-env-vars="FRONTEND_URL=https://your-frontend-url"
   ```

#### 4. Secrets Not Found

**Error:** `Secret "DD_API_KEY" not found`

**Solution:**
```bash
# List secrets
gcloud secrets list

# Create missing secret
echo -n "your_key_value" | gcloud secrets create DD_API_KEY --data-file=-

# Update service to use secret
gcloud run services update datadog-cspm-backend \
    --region $REGION \
    --set-secrets="DD_API_KEY=DD_API_KEY:latest"
```

#### 5. Permission Denied

**Error:** `Permission denied` when accessing secrets

**Solution:**
```bash
# Grant access to compute service account
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')
gcloud secrets add-iam-policy-binding DD_API_KEY \
    --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
    --role="roles/secretmanager.secretAccessor"
```

---

## Cost Optimization

### Estimated Costs

With default configuration:

| Service | Usage | Cost/Month |
|---------|-------|------------|
| Backend (idle) | 0 requests | **$0** |
| Backend (1000 req/day) | ~30K req/month | ~$0.50 |
| Frontend (idle) | 0 requests | **$0** |
| Frontend (1000 req/day) | ~30K req/month | ~$0.20 |
| Secret Manager | 3 secrets | ~$0.18 |
| **Total (light usage)** | | **~$0.90/month** |

### Cost Optimization Tips

1. **Scale to Zero**
   ```bash
   # Already configured in deployment
   --min-instances 0
   ```

2. **Reduce Memory**
   ```bash
   # If not using all allocated memory
   --memory 256Mi  # frontend
   --memory 512Mi  # backend
   ```

3. **Set Request Timeout**
   ```bash
   # Prevent long-running requests
   --timeout 60  # seconds
   ```

4. **Use Regional Deployment**
   ```bash
   # Cheaper than multi-region
   --region us-central1
   ```

5. **Monitor Usage**
   ```bash
   # Set up budget alerts
   gcloud billing budgets create \
       --billing-account=BILLING_ACCOUNT_ID \
       --display-name="Cloud Run Budget" \
       --budget-amount=10USD
   ```

---

## Updating Deployed Services

### Update Backend Code

```bash
# Simply redeploy
gcloud run deploy datadog-cspm-backend \
    --source . \
    --dockerfile Dockerfile.backend \
    --region $REGION
```

### Update Frontend Code

```bash
# Redeploy with backend URL
BACKEND_URL=$(gcloud run services describe datadog-cspm-backend \
    --region $REGION --format 'value(status.url)')

gcloud run deploy datadog-cspm-frontend \
    --source . \
    --dockerfile Dockerfile.frontend \
    --build-arg VITE_BACKEND_URL=$BACKEND_URL \
    --region $REGION
```

### Update Secrets

```bash
# Update secret value
echo -n "new_value" | gcloud secrets versions add DD_API_KEY --data-file=-

# Service will automatically use new version on next cold start
# Or force restart:
gcloud run services update datadog-cspm-backend --region $REGION
```

---

## Custom Domain

### Add Custom Domain

1. **In Cloud Console:**
   - Go to Cloud Run → Select service → "Manage Custom Domains"
   - Add your domain
   - Update DNS records as instructed

2. **Via gcloud:**
   ```bash
   gcloud beta run domain-mappings create \
       --service datadog-cspm-frontend \
       --domain your-domain.com \
       --region $REGION
   ```

---

## Security Best Practices

### 1. Use Least Privilege

```bash
# Create custom service account with minimal permissions
gcloud iam service-accounts create cspm-backend-sa \
    --display-name="CSPM Backend Service Account"

# Deploy with custom service account
gcloud run deploy datadog-cspm-backend \
    --service-account=cspm-backend-sa@PROJECT_ID.iam.gserviceaccount.com
```

### 2. Enable VPC Connector (Optional)

For enhanced security, connect to VPC:

```bash
gcloud compute networks vpc-access connectors create cspm-connector \
    --region $REGION \
    --range 10.8.0.0/28

gcloud run services update datadog-cspm-backend \
    --vpc-connector cspm-connector \
    --region $REGION
```

### 3. Add Authentication (Optional)

Require authentication:

```bash
# Remove public access
gcloud run services update datadog-cspm-frontend \
    --no-allow-unauthenticated \
    --region $REGION

# Users will need to authenticate with Google
```

---

## Cleanup

### Delete Services

```bash
# Delete frontend
gcloud run services delete datadog-cspm-frontend --region $REGION --quiet

# Delete backend
gcloud run services delete datadog-cspm-backend --region $REGION --quiet

# Delete secrets
gcloud secrets delete DD_API_KEY --quiet
gcloud secrets delete DD_APP_KEY --quiet
gcloud secrets delete GEMINI_API_KEY --quiet
```

---

## Quick Reference

### Useful Commands

```bash
# List all services
gcloud run services list

# Describe service
gcloud run services describe SERVICE_NAME --region $REGION

# View logs
gcloud run logs read SERVICE_NAME --region $REGION

# Update service
gcloud run services update SERVICE_NAME --region $REGION

# Get service URL
gcloud run services describe SERVICE_NAME --region $REGION --format='value(status.url)'

# List revisions
gcloud run revisions list --service=SERVICE_NAME --region=$REGION

# Rollback to previous revision
gcloud run services update-traffic SERVICE_NAME \
    --to-revisions=REVISION_NAME=100 \
    --region $REGION
```

---

## Next Steps

After successful deployment:

1. ✅ Test the application
2. ✅ Set up monitoring alerts
3. ✅ Configure custom domain (optional)
4. ✅ Add authentication (optional)
5. ✅ Set up CI/CD pipeline (GitHub Actions, Cloud Build)

---

## Support

- **GCP Documentation:** https://cloud.google.com/run/docs
- **Application Issues:** See [Troubleshooting Guide](./docs/troubleshooting/)
- **Security:** See [Security Fixes](./SECURITY_FIXES_COMPLETE.md)

---

**Deployment Status:** Ready for Production  
**Estimated Monthly Cost:** $1-5 (light usage)  
**Deployment Time:** 5-10 minutes  
**Auto-scaling:** Yes (0-10 instances)  
**HTTPS:** Automatic  
**Global:** Yes


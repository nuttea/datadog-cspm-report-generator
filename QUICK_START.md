# Quick Start Guide

Get your Datadog CSPM Report Generator up and running in minutes!

## ⚡ 5-Minute Deploy

### Step 1: Prerequisites

Ensure you have:
- ✅ Google Cloud Project (with billing)
- ✅ `gcloud` CLI installed and authenticated
- ✅ Datadog API key and APP key
- ✅ Gemini API key

### Step 2: Clone & Configure

```bash
# Clone repository
git clone <your-repo-url>
cd datadog-cspm-report-generator

# Copy environment template
cp .env.example .env

# Edit .env with your credentials
nano .env  # or use your preferred editor
```

**Minimum required in `.env`:**
```bash
DD_API_KEY=your_datadog_api_key
DD_APP_KEY=your_datadog_app_key
GEMINI_API_KEY=your_gemini_api_key
GCP_PROJECT_ID=your-gcp-project
GCP_REGION=us-central1
SERVICE_NAME=datadog-cspm-report-generator
```

### Step 3: Deploy

```bash
# Make script executable
chmod +x deploy-cloud-run.sh

# Deploy (takes ~7-10 minutes)
./deploy-cloud-run.sh
```

### Step 4: Access

```bash
# URL will be displayed at the end:
https://datadog-cspm-report-generator-<hash>.run.app
```

**That's it!** 🎉

---

## 🧪 Local Testing (Optional)

Test locally before deploying:

```bash
# Make test script executable
chmod +x test-local.sh

# Start local environment
./test-local.sh

# Access at:
http://localhost:8080
```

---

## 🔍 Verify Deployment

### 1. Health Checks

```bash
# Get service URL
SERVICE_URL=$(gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 --format='value(status.url)')

# Check main health
curl $SERVICE_URL/health

# Check backend health
curl $SERVICE_URL/backend-health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2025-11-16T...",
  "service": "datadog-cspm-report-generator",
  "version": "1.0.1"
}
```

### 2. Test API Endpoint

```bash
# Test findings count (requires valid Datadog keys)
curl -X POST $SERVICE_URL/api/findings/count \
  -H "Content-Type: application/json" \
  -d '{"region":"us1"}'
```

### 3. Open Web App

```bash
# Open in browser
open $SERVICE_URL

# Or just visit the URL directly
```

Click **"Fetch Findings for Preview"** to test the full flow.

---

## 🐛 Troubleshooting

### Issue: Deployment fails

**Check logs:**
```bash
# View Cloud Build logs
gcloud builds list --limit=1

# View specific build
gcloud builds log <BUILD_ID>
```

### Issue: 500 errors in web app

**Run diagnostics:**
```bash
./troubleshoot-sidecar.sh
```

**Check backend logs:**
```bash
gcloud logging read \
  "resource.labels.service_name=datadog-cspm-report-generator \
   AND labels.container_name=backend-sidecar \
   AND severity>=ERROR" \
  --limit=10
```

### Issue: "Unauthorized" errors

**Verify secrets:**
```bash
# Check secrets exist
gcloud secrets list | grep -E "DD_API_KEY|DD_APP_KEY|GEMINI_API_KEY"

# Test Datadog credentials
curl -H "DD-API-KEY: ${DD_API_KEY}" \
     -H "DD-APPLICATION-KEY: ${DD_APP_KEY}" \
     "https://api.datadoghq.com/api/v1/validate"
```

---

## 📊 Monitor Your Deployment

### View in GCP Console

```bash
# Open Cloud Run service
open "https://console.cloud.google.com/run/detail/us-central1/datadog-cspm-report-generator"
```

### View in Datadog

- **APM Traces**: https://app.datadoghq.com/apm/traces?query=service%3Adatadog-cspm-report-generator
- **Logs**: https://app.datadoghq.com/logs?query=service%3Adatadog-cspm-report-generator
- **Infrastructure**: https://app.datadoghq.com/infrastructure

---

## 🔄 Update & Redeploy

```bash
# Pull latest changes
git pull

# Redeploy
./deploy-cloud-run.sh
```

The deployment script handles:
- ✅ Rebuilding changed containers
- ✅ Updating secrets (if changed)
- ✅ Zero-downtime deployment
- ✅ Automatic rollback on failure

---

## 🧹 Cleanup

To delete everything:

```bash
# Delete Cloud Run service
gcloud run services delete datadog-cspm-report-generator --region=us-central1

# Delete container images
gcloud artifacts docker images list \
  --repository=datadog-cspm-generator \
  --location=us-central1 \
  --format='value(package)' | \
  xargs -I {} gcloud artifacts docker images delete {} --quiet

# Delete secrets (optional)
gcloud secrets delete DD_API_KEY --quiet
gcloud secrets delete DD_APP_KEY --quiet
gcloud secrets delete GEMINI_API_KEY --quiet
```

---

## 📚 Next Steps

- **[Full Documentation](docs/README.md)** - Complete docs index
- **[Deployment Guide](docs/deployment/DEPLOYMENT_GUIDE.md)** - Detailed deployment info
- **[Troubleshooting](docs/troubleshooting/QUICK_TROUBLESHOOT.md)** - Common issues
- **[Architecture](docs/deployment/IMPLEMENTATION_SUMMARY.md)** - How it works

---

## 🎯 Key Commands Reference

```bash
# Deploy
./deploy-cloud-run.sh

# Test locally
./test-local.sh

# Troubleshoot
./troubleshoot-sidecar.sh

# View logs
gcloud logging read "resource.labels.service_name=datadog-cspm-report-generator" --limit=50

# Get service URL
gcloud run services describe datadog-cspm-report-generator --region=us-central1 --format='value(status.url)'

# Delete service
gcloud run services delete datadog-cspm-report-generator --region=us-central1
```

---

**Questions?** Check the [troubleshooting guide](docs/troubleshooting/QUICK_TROUBLESHOOT.md) or run `./troubleshoot-sidecar.sh`



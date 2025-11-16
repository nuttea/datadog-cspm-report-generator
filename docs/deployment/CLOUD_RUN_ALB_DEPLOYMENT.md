# Cloud Run Deployment with Application Load Balancer

**Target Environment:** GCP Cloud Run with Application Load Balancer (ALB) and Serverless NEG  
**Date:** November 15, 2025  
**Status:** Production Ready

## Overview

This guide covers deploying the Datadog CSPM Report Generator to Google Cloud Run with two services behind a GCP Application Load Balancer using Serverless Network Endpoint Groups (NEGs).

## Architecture

### Services

1. **Frontend Service:** `datadog-cspm-report-generator`
   - **Public URL:** `https://datadog-cspm-report-generator.platform-engineering-demo.dev`
   - **Technology:** React + Vite, served by Nginx
   - **Resources:** 256Mi memory, 1 CPU
   - **Port:** 8080

2. **Backend API Service:** `datadog-cspm-report-generator-api`
   - **Public URL:** `https://datadog-cspm-report-generator-api.platform-engineering-demo.dev`
   - **Technology:** Node.js + Express
   - **Resources:** 512Mi memory, 1 CPU
   - **Port:** 8080

### Load Balancer Setup

```
Internet
    |
    v
GCP Application Load Balancer (ALB)
    |
    +-- platform-engineering-demo.dev
        |
        +-- datadog-cspm-report-generator.* --> Serverless NEG --> Frontend Cloud Run
        |
        +-- datadog-cspm-report-generator-api.* --> Serverless NEG --> Backend Cloud Run
```

## Prerequisites

### 1. Install Tools

```bash
# Install gcloud CLI
curl https://sdk.cloud.google.com | bash
exec -l $SHELL

# Initialize gcloud
gcloud init

# Install Docker (if building locally)
# macOS: brew install docker
# Linux: Follow official Docker installation guide
```

### 2. Set Environment Variables

```bash
# Required
export GCP_PROJECT_ID="your-gcp-project-id"
export GCP_REGION="us-central1"  # or your preferred region

# Optional (uses defaults if not set)
export DOMAIN_BASE="platform-engineering-demo.dev"
```

### 3. Store Secrets in Google Secret Manager

```bash
# Create secrets for API keys
echo -n "your-dd-api-key" | gcloud secrets create DD_API_KEY \
  --project=$GCP_PROJECT_ID \
  --data-file=-

echo -n "your-dd-app-key" | gcloud secrets create DD_APP_KEY \
  --project=$GCP_PROJECT_ID \
  --data-file=-

echo -n "your-gemini-api-key" | gcloud secrets create GEMINI_API_KEY \
  --project=$GCP_PROJECT_ID \
  --data-file=-

# Grant Cloud Run service account access to secrets
PROJECT_NUMBER=$(gcloud projects describe $GCP_PROJECT_ID --format='value(projectNumber)')

gcloud secrets add-iam-policy-binding DD_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding DD_APP_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

## Deployment Steps

### Step 1: Deploy Cloud Run Services

Run the deployment script:

```bash
# From project root
chmod +x deploy-cloud-run.sh
./deploy-cloud-run.sh
```

This script will:
1. ✅ Enable required GCP APIs
2. ✅ Build and deploy the backend service
3. ✅ Build and deploy the frontend service (with backend URL baked in)
4. ✅ Configure CORS settings
5. ✅ Output all URLs

### Step 2: Configure Application Load Balancer

#### A. Create Backend Services with Serverless NEGs

```bash
# Create Serverless NEG for Backend API
gcloud compute network-endpoint-groups create datadog-cspm-backend-neg \
  --region=$GCP_REGION \
  --network-endpoint-type=serverless \
  --cloud-run-service=datadog-cspm-report-generator-api

# Create Backend Service for Backend API
gcloud compute backend-services create datadog-cspm-backend-service \
  --global \
  --load-balancing-scheme=EXTERNAL_MANAGED

# Add NEG to Backend Service
gcloud compute backend-services add-backend datadog-cspm-backend-service \
  --global \
  --network-endpoint-group=datadog-cspm-backend-neg \
  --network-endpoint-group-region=$GCP_REGION

# Create Serverless NEG for Frontend
gcloud compute network-endpoint-groups create datadog-cspm-frontend-neg \
  --region=$GCP_REGION \
  --network-endpoint-type=serverless \
  --cloud-run-service=datadog-cspm-report-generator

# Create Backend Service for Frontend
gcloud compute backend-services create datadog-cspm-frontend-service \
  --global \
  --load-balancing-scheme=EXTERNAL_MANAGED

# Add NEG to Backend Service
gcloud compute backend-services add-backend datadog-cspm-frontend-service \
  --global \
  --network-endpoint-group=datadog-cspm-frontend-neg \
  --network-endpoint-group-region=$GCP_REGION
```

#### B. Create URL Maps and Host Rules

```bash
# Create URL map
gcloud compute url-maps create datadog-cspm-url-map \
  --default-service=datadog-cspm-frontend-service

# Add path matcher for backend API
gcloud compute url-maps add-path-matcher datadog-cspm-url-map \
  --path-matcher-name=api-matcher \
  --default-service=datadog-cspm-backend-service \
  --new-hosts=datadog-cspm-report-generator-api.platform-engineering-demo.dev

# Add path matcher for frontend
gcloud compute url-maps add-path-matcher datadog-cspm-url-map \
  --path-matcher-name=frontend-matcher \
  --default-service=datadog-cspm-frontend-service \
  --new-hosts=datadog-cspm-report-generator.platform-engineering-demo.dev
```

#### C. Create SSL Certificate

```bash
# Create a managed SSL certificate
gcloud compute ssl-certificates create datadog-cspm-cert \
  --domains=datadog-cspm-report-generator.platform-engineering-demo.dev,datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --global
```

#### D. Create HTTPS Target Proxy and Forwarding Rule

```bash
# Create target HTTPS proxy
gcloud compute target-https-proxies create datadog-cspm-https-proxy \
  --url-map=datadog-cspm-url-map \
  --ssl-certificates=datadog-cspm-cert

# Reserve a static IP address
gcloud compute addresses create datadog-cspm-ip \
  --ip-version=IPV4 \
  --global

# Get the IP address
STATIC_IP=$(gcloud compute addresses describe datadog-cspm-ip --global --format='value(address)')
echo "Static IP: $STATIC_IP"

# Create forwarding rule
gcloud compute forwarding-rules create datadog-cspm-https-rule \
  --address=datadog-cspm-ip \
  --global \
  --target-https-proxy=datadog-cspm-https-proxy \
  --ports=443
```

#### E. Configure DNS

Add A records in your DNS provider for `platform-engineering-demo.dev`:

```
datadog-cspm-report-generator.platform-engineering-demo.dev      A  <STATIC_IP>
datadog-cspm-report-generator-api.platform-engineering-demo.dev  A  <STATIC_IP>
```

### Step 3: Verify Deployment

```bash
# Check Cloud Run services
gcloud run services list --platform=managed --region=$GCP_REGION

# Check SSL certificate status (may take 15-60 minutes to provision)
gcloud compute ssl-certificates describe datadog-cspm-cert --global

# Test endpoints
curl -I https://datadog-cspm-report-generator-api.platform-engineering-demo.dev/health
curl -I https://datadog-cspm-report-generator.platform-engineering-demo.dev/health
```

## Post-Deployment Configuration

### Environment Variables

The deployment script automatically configures:

**Backend Service:**
- `NODE_ENV=production`
- `FRONTEND_URL=https://datadog-cspm-report-generator.platform-engineering-demo.dev`
- `DD_API_KEY` (from Secret Manager)
- `DD_APP_KEY` (from Secret Manager)
- `GEMINI_API_KEY` (from Secret Manager)

**Frontend Service:**
- `VITE_BACKEND_URL=https://datadog-cspm-report-generator-api.platform-engineering-demo.dev` (baked into build)

### CORS Configuration

CORS is automatically configured in the backend to allow requests from:
- `https://datadog-cspm-report-generator.platform-engineering-demo.dev`

If you need to add additional origins, update the backend service:

```bash
gcloud run services update datadog-cspm-report-generator-api \
  --region=$GCP_REGION \
  --set-env-vars="FRONTEND_URL=https://datadog-cspm-report-generator.platform-engineering-demo.dev,ADDITIONAL_ORIGINS=https://other-domain.com"
```

## Monitoring and Logging

### View Logs

```bash
# Backend logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator-api" \
  --limit 50 \
  --format json

# Frontend logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator" \
  --limit 50 \
  --format json
```

### Set Up Monitoring

```bash
# Enable monitoring API
gcloud services enable monitoring.googleapis.com

# Create uptime check for frontend
gcloud monitoring uptime create datadog-cspm-frontend-check \
  --resource-type=uptime-url \
  --host=datadog-cspm-report-generator.platform-engineering-demo.dev \
  --path=/health

# Create uptime check for backend
gcloud monitoring uptime create datadog-cspm-backend-check \
  --resource-type=uptime-url \
  --host=datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --path=/health
```

## Updating the Application

### Update Backend

```bash
# Update backend code and redeploy
gcloud run deploy datadog-cspm-report-generator-api \
  --source . \
  --dockerfile Dockerfile.backend \
  --region=$GCP_REGION
```

### Update Frontend

```bash
# Update frontend code and redeploy
gcloud run deploy datadog-cspm-report-generator \
  --source . \
  --dockerfile Dockerfile.frontend \
  --build-arg VITE_BACKEND_URL=https://datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --region=$GCP_REGION
```

### Rolling Back

```bash
# List revisions
gcloud run revisions list --service=datadog-cspm-report-generator-api --region=$GCP_REGION

# Rollback to a specific revision
gcloud run services update-traffic datadog-cspm-report-generator-api \
  --to-revisions=datadog-cspm-report-generator-api-00001-xyz=100 \
  --region=$GCP_REGION
```

## Troubleshooting

### Issue: 502 Bad Gateway

**Possible Causes:**
- Backend service not responding
- Health check failing
- Cold start timeout

**Solutions:**
```bash
# Check backend service logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator-api" --limit 50

# Increase memory/CPU
gcloud run services update datadog-cspm-report-generator-api \
  --memory 1Gi \
  --cpu 2 \
  --region=$GCP_REGION

# Adjust timeout
gcloud run services update datadog-cspm-report-generator-api \
  --timeout 300 \
  --region=$GCP_REGION
```

### Issue: CORS Errors

**Possible Causes:**
- Incorrect FRONTEND_URL in backend
- Missing CORS headers

**Solutions:**
```bash
# Verify backend environment variables
gcloud run services describe datadog-cspm-report-generator-api \
  --region=$GCP_REGION \
  --format='value(spec.template.spec.containers[0].env)'

# Update FRONTEND_URL
gcloud run services update datadog-cspm-report-generator-api \
  --region=$GCP_REGION \
  --set-env-vars="FRONTEND_URL=https://datadog-cspm-report-generator.platform-engineering-demo.dev"
```

### Issue: SSL Certificate Not Provisioning

**Possible Causes:**
- DNS not configured correctly
- Certificate quota exceeded

**Solutions:**
```bash
# Check certificate status
gcloud compute ssl-certificates describe datadog-cspm-cert --global

# Verify DNS records
dig datadog-cspm-report-generator.platform-engineering-demo.dev
dig datadog-cspm-report-generator-api.platform-engineering-demo.dev
```

## Cost Optimization

### 1. Reduce Minimum Instances

```bash
# Set minimum instances to 0 (default)
gcloud run services update datadog-cspm-report-generator-api \
  --min-instances 0 \
  --region=$GCP_REGION
```

### 2. Enable CPU Throttling

```bash
# Only allocate CPU during request processing
gcloud run services update datadog-cspm-report-generator-api \
  --cpu-throttling \
  --region=$GCP_REGION
```

### 3. Set Concurrency

```bash
# Allow more concurrent requests per instance
gcloud run services update datadog-cspm-report-generator-api \
  --concurrency 80 \
  --region=$GCP_REGION
```

## Security Best Practices

1. **✅ API Keys in Secret Manager:** Never commit secrets to Git
2. **✅ CORS Configuration:** Restrict to specific origins
3. **✅ HTTPS Only:** Force SSL/TLS encryption
4. **✅ IAM Permissions:** Use principle of least privilege
5. **✅ Service Account:** Use dedicated service account per service
6. **✅ VPC Connector:** (Optional) For private network access

## Next Steps

1. ✅ Deploy services to Cloud Run
2. ✅ Configure Application Load Balancer
3. ✅ Set up DNS records
4. ✅ Enable monitoring and alerts
5. ✅ Configure backup and disaster recovery
6. ✅ Set up CI/CD pipeline (Cloud Build)

## Additional Resources

- [Cloud Run Documentation](https://cloud.google.com/run/docs)
- [Application Load Balancer Documentation](https://cloud.google.com/load-balancing/docs/https)
- [Serverless NEG Documentation](https://cloud.google.com/load-balancing/docs/negs/serverless-neg-concepts)
- [Secret Manager Documentation](https://cloud.google.com/secret-manager/docs)

## Support

For issues or questions:
1. Check logs in Cloud Logging
2. Review Cloud Run service health
3. Verify Secret Manager access
4. Check ALB configuration
5. Contact platform engineering team

---

**Last Updated:** November 15, 2025  
**Version:** 1.0.0


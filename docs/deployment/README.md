# Deployment Documentation

## Overview

This section contains all documentation related to deploying the Datadog CSPM Report Generator to production environments.

## Quick Links

### 🚀 Getting Started

- **[Quick Deploy Guide](./QUICK_DEPLOY.md)** - Fast track deployment to Cloud Run (~15-20 minutes)
- **[Full Deployment Guide](./CLOUD_RUN_ALB_DEPLOYMENT.md)** - Complete setup with ALB, SSL, and DNS
- **[Deployment Checklist](./DEPLOYMENT_CHECKLIST.md)** - Step-by-step verification checklist
- **[Cloud Build Configuration](./CLOUDBUILD.md)** - Docker image build configuration
- **[.env File Support](./DOTENV_SUPPORT.md)** - Automatic environment variable loading
- **[Environment Variables](./ENV_VARIABLES.md)** - Complete environment variables reference
- **[Environment Setup](../../ENV_SETUP.md)** - Configure environment variables and secrets

### 📋 Deployment Options

| Option | Environment | Time to Deploy | Complexity | Best For |
|--------|-------------|---------------|------------|----------|
| **[Cloud Run + ALB](./CLOUD_RUN_ALB_DEPLOYMENT.md)** | Google Cloud Platform | 15-20 mins | Medium | Production with custom domain |
| **[Cloud Run (Simple)](./QUICK_DEPLOY.md)** | Google Cloud Platform | 10-15 mins | Low | Quick production deployment |
| **[Local Development](../../QUICK_START_BACKEND.md)** | Local Machine | 5 mins | Very Low | Development and testing |

## Architecture

### Production Setup

```
┌─────────────────────────────────────────────────────────────┐
│                         Internet                             │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
         ┌───────────────────────────────┐
         │  GCP Application Load Balancer │
         │  (ALB with Serverless NEGs)    │
         └──────────┬────────────┬────────┘
                    │            │
        ┌───────────┘            └───────────┐
        │                                    │
        ▼                                    ▼
┌──────────────────┐              ┌──────────────────┐
│  Frontend        │              │  Backend API     │
│  Cloud Run       │              │  Cloud Run       │
├──────────────────┤              ├──────────────────┤
│ Service:         │              │ Service:         │
│ datadog-cspm-    │              │ datadog-cspm-    │
│ report-generator │              │ report-generator │
│                  │              │ -api             │
├──────────────────┤              ├──────────────────┤
│ • React + Vite   │              │ • Node.js        │
│ • Nginx          │              │ • Express        │
│ • Port: 8080     │              │ • Port: 8080     │
│ • 256Mi / 1 CPU  │              │ • 512Mi / 1 CPU  │
└──────────────────┘              └────────┬─────────┘
                                           │
                                           ▼
                                  ┌─────────────────┐
                                  │ Google Secret   │
                                  │ Manager         │
                                  ├─────────────────┤
                                  │ • DD_API_KEY    │
                                  │ • DD_APP_KEY    │
                                  │ • GEMINI_API_KEY│
                                  └─────────────────┘
```

### Service Endpoints

| Service | URL Pattern | Purpose |
|---------|-------------|---------|
| **Frontend** | `datadog-cspm-report-generator.platform-engineering-demo.dev` | Web UI for report generation |
| **Backend** | `datadog-cspm-report-generator-api.platform-engineering-demo.dev` | API proxy for Datadog calls |

## Deployment Workflow

### Step 1: Prerequisites

```bash
# Install gcloud CLI
curl https://sdk.cloud.google.com | bash

# Set project
export GCP_PROJECT_ID="your-project-id"
export GCP_REGION="us-central1"
export DOMAIN_BASE="platform-engineering-demo.dev"

# Authenticate
gcloud auth login
gcloud config set project $GCP_PROJECT_ID
```

### Step 2: Create Secrets

```bash
# Store API keys in Secret Manager
echo -n "YOUR_DD_API_KEY" | gcloud secrets create DD_API_KEY --data-file=-
echo -n "YOUR_DD_APP_KEY" | gcloud secrets create DD_APP_KEY --data-file=-
echo -n "YOUR_GEMINI_KEY" | gcloud secrets create GEMINI_API_KEY --data-file=-
```

### Step 3: Deploy Services

```bash
# Run automated deployment
chmod +x deploy-cloud-run.sh
./deploy-cloud-run.sh
```

### Step 4: Configure Load Balancer

See [Full Deployment Guide](./CLOUD_RUN_ALB_DEPLOYMENT.md#step-2-configure-application-load-balancer) for detailed ALB setup.

### Step 5: Configure DNS

Add A records pointing to the ALB static IP:

```
datadog-cspm-report-generator.platform-engineering-demo.dev      A  <STATIC_IP>
datadog-cspm-report-generator-api.platform-engineering-demo.dev  A  <STATIC_IP>
```

## Environment Variables

### Backend Service

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `NODE_ENV` | Environment (production/development) | Yes | `production` |
| `PORT` | Server port (Cloud Run overrides) | No | `8080` |
| `DD_API_KEY` | Datadog API key (from Secret Manager) | Yes | - |
| `DD_APP_KEY` | Datadog APP key (from Secret Manager) | Yes | - |
| `GEMINI_API_KEY` | Google Gemini API key (from Secret Manager) | Yes | - |
| `FRONTEND_URL` | Frontend origin for CORS | Yes | Set by deployment script |

### Frontend Service

| Variable | Description | Required | Build-time |
|----------|-------------|----------|------------|
| `VITE_BACKEND_URL` | Backend API URL | Yes | Yes (baked into build) |

## Security Considerations

### ✅ Implemented Security Features

1. **API Key Protection**
   - All keys stored in Google Secret Manager
   - Backend proxies all Datadog API calls
   - No keys exposed to browser

2. **CORS Configuration**
   - Strict origin validation
   - Only allows configured frontend URL
   - Credentials support for authenticated requests

3. **SSL/TLS**
   - Managed SSL certificates
   - Automatic renewal
   - HTTPS-only communication

4. **IAM & Permissions**
   - Service accounts with minimal permissions
   - Secret Manager access via IAM bindings
   - Cloud Run authentication

5. **Input Validation**
   - Request body validation
   - Region validation
   - Rate limiting (Cloud Run native)

### Security Best Practices

- ✅ Never commit `.env` files with real keys
- ✅ Use Secret Manager for all sensitive data
- ✅ Rotate API keys regularly
- ✅ Monitor access logs
- ✅ Set up alerts for anomalous behavior
- ✅ Use VPC Service Controls (optional, for enterprise)

## Monitoring & Operations

### Health Checks

Both services expose `/health` endpoints:

```bash
# Frontend health check
curl https://datadog-cspm-report-generator.platform-engineering-demo.dev/health

# Backend health check
curl https://datadog-cspm-report-generator-api.platform-engineering-demo.dev/health
```

### Logging

```bash
# View backend logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator-api" --limit 50

# View frontend logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator" --limit 50

# Follow logs in real-time
gcloud alpha logging tail "resource.type=cloud_run_revision"
```

### Monitoring

```bash
# Set up uptime checks
gcloud monitoring uptime create datadog-cspm-frontend-check \
  --resource-type=uptime-url \
  --host=datadog-cspm-report-generator.platform-engineering-demo.dev \
  --path=/health

gcloud monitoring uptime create datadog-cspm-backend-check \
  --resource-type=uptime-url \
  --host=datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --path=/health
```

## Updating Services

### Update Backend Only

```bash
gcloud run deploy datadog-cspm-report-generator-api \
  --source . \
  --dockerfile Dockerfile.backend \
  --region=$GCP_REGION
```

### Update Frontend Only

```bash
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

# Rollback to specific revision
gcloud run services update-traffic datadog-cspm-report-generator-api \
  --to-revisions=<REVISION_NAME>=100 \
  --region=$GCP_REGION
```

## Cost Optimization

### Current Configuration

| Resource | Cost Driver | Optimization |
|----------|-------------|--------------|
| Cloud Run | Request count, CPU-seconds | Min instances = 0 |
| Load Balancer | Forwarding rules, data transfer | Single ALB for both services |
| Secret Manager | Secret versions, access ops | Minimal secret versions |
| Cloud Build | Build minutes | Efficient Dockerfiles |

### Optimization Tips

1. **Set min-instances to 0** for services with low traffic
2. **Enable CPU throttling** to only allocate during requests
3. **Use concurrency limits** to maximize instance utilization
4. **Optimize Docker images** to reduce build time
5. **Enable CDN** for static assets (Cloud CDN)

## Troubleshooting

### Common Issues

| Issue | Solution | Documentation |
|-------|----------|---------------|
| 502 Bad Gateway | Check service logs, increase timeout | [Troubleshooting](./CLOUD_RUN_ALB_DEPLOYMENT.md#troubleshooting) |
| CORS Errors | Verify FRONTEND_URL env var | [CORS Configuration](../../CORS_PROXY_VERIFICATION.md) |
| SSL Pending | Wait 15-60 minutes for provisioning | [SSL Setup](./CLOUD_RUN_ALB_DEPLOYMENT.md#issue-ssl-certificate-not-provisioning) |
| Authentication Errors | Check Secret Manager permissions | [Security Setup](../../SECURITY_FIXES_COMPLETE.md) |

## CI/CD Integration

### GitHub Actions (Example)

```yaml
name: Deploy to Cloud Run

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Set up Cloud SDK
        uses: google-github-actions/setup-gcloud@v0
        with:
          service_account_key: ${{ secrets.GCP_SA_KEY }}
          project_id: ${{ secrets.GCP_PROJECT_ID }}
      
      - name: Deploy Backend
        run: |
          gcloud run deploy datadog-cspm-report-generator-api \
            --source . \
            --dockerfile Dockerfile.backend \
            --region us-central1
      
      - name: Deploy Frontend
        run: |
          gcloud run deploy datadog-cspm-report-generator \
            --source . \
            --dockerfile Dockerfile.frontend \
            --build-arg VITE_BACKEND_URL=https://datadog-cspm-report-generator-api.platform-engineering-demo.dev \
            --region us-central1
```

## Additional Resources

- 📘 [Google Cloud Run Documentation](https://cloud.google.com/run/docs)
- 📘 [Application Load Balancer Documentation](https://cloud.google.com/load-balancing/docs/https)
- 📘 [Secret Manager Documentation](https://cloud.google.com/secret-manager/docs)
- 📘 [Serverless NEG Documentation](https://cloud.google.com/load-balancing/docs/negs/serverless-neg-concepts)

## Support

For deployment issues:
1. Check [Troubleshooting Guide](./CLOUD_RUN_ALB_DEPLOYMENT.md#troubleshooting)
2. Review Cloud Logging
3. Verify IAM permissions
4. Contact platform engineering team

---

**Last Updated:** November 15, 2025  
**Maintained By:** Platform Engineering Team


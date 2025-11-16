# ✅ Cloud Run Deployment - Ready for Production

**Date:** November 15, 2025  
**Status:** READY FOR DEPLOYMENT  
**Target Environment:** Google Cloud Run + Application Load Balancer

---

## 📋 What Has Been Configured

### ✅ 1. Service Names
- **Frontend Service:** `datadog-cspm-report-generator`
- **Backend Service:** `datadog-cspm-report-generator-api`

### ✅ 2. Public URLs (via ALB)
- **Frontend:** `https://datadog-cspm-report-generator.platform-engineering-demo.dev`
- **Backend API:** `https://datadog-cspm-report-generator-api.platform-engineering-demo.dev`

### ✅ 3. Domain Configuration
- **Base Domain:** `platform-engineering-demo.dev`
- **URL Pattern:** `<service>.<domain-base>`

### ✅ 4. Deployment Files Updated

| File | Status | Description |
|------|--------|-------------|
| `deploy-cloud-run.sh` | ✅ Updated | Automated deployment script with correct service names and URLs |
| `Dockerfile.backend` | ✅ Ready | Node.js backend container |
| `Dockerfile.frontend` | ✅ Ready | Multi-stage React + Nginx container |
| `nginx.conf` | ✅ Ready | Port 8080, health checks, SPA routing |
| `server/index.js` | ✅ Ready | Health endpoint, CORS, API proxy |

### ✅ 5. Documentation Created

| Document | Purpose |
|----------|---------|
| `docs/deployment/CLOUD_RUN_ALB_DEPLOYMENT.md` | Complete deployment guide with ALB setup |
| `docs/deployment/QUICK_DEPLOY.md` | Fast-track deployment (~15-20 mins) |
| `docs/deployment/README.md` | Deployment documentation index |
| `docs/deployment/DEPLOYMENT_SUMMARY.md` | Configuration summary and next steps |
| `README.md` (updated) | Added deployment section with architecture |

---

## 🚀 How to Deploy

### Prerequisites (5 minutes)

**Option A: Using .env file (Recommended)**

```bash
# 1. Create .env file with your configuration
cat > .env << EOF
GCP_PROJECT_ID=your-gcp-project-id
GCP_REGION=us-central1
DOMAIN_BASE=platform-engineering-demo.dev
EOF

# 2. Authenticate with GCP
gcloud auth login
# Note: The deployment script will automatically load .env and set project
```

**Option B: Using environment variables**

```bash
# 1. Set environment variables
export GCP_PROJECT_ID="your-gcp-project-id"
export GCP_REGION="us-central1"
export DOMAIN_BASE="platform-engineering-demo.dev"

# 2. Authenticate with GCP
gcloud auth login
gcloud config set project $GCP_PROJECT_ID
```

### Create Secrets (2 minutes)

```bash
# Create secrets in Google Secret Manager
echo -n "YOUR_DD_API_KEY" | gcloud secrets create DD_API_KEY --data-file=-
echo -n "YOUR_DD_APP_KEY" | gcloud secrets create DD_APP_KEY --data-file=-
echo -n "YOUR_GEMINI_KEY" | gcloud secrets create GEMINI_API_KEY --data-file=-

# Grant access to Cloud Run service account
PROJECT_NUMBER=$(gcloud projects describe $GCP_PROJECT_ID --format='value(projectNumber)')
for SECRET in DD_API_KEY DD_APP_KEY GEMINI_API_KEY; do
  gcloud secrets add-iam-policy-binding $SECRET \
    --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
    --role="roles/secretmanager.secretAccessor"
done
```

### Deploy Services (10-15 minutes)

```bash
# Run the automated deployment script
chmod +x deploy-cloud-run.sh
./deploy-cloud-run.sh
```

The script will:
1. ✅ Enable required GCP APIs
2. ✅ Build and deploy backend service
3. ✅ Build and deploy frontend service
4. ✅ Configure environment variables
5. ✅ Set up CORS
6. ✅ Display deployment URLs

### Configure Load Balancer (10-15 minutes)

See the **[detailed ALB setup guide](./docs/deployment/CLOUD_RUN_ALB_DEPLOYMENT.md#step-2-configure-application-load-balancer)** or use this quick version:

```bash
# 1. Create Serverless NEGs
gcloud compute network-endpoint-groups create datadog-cspm-backend-neg \
  --region=$GCP_REGION \
  --network-endpoint-type=serverless \
  --cloud-run-service=datadog-cspm-report-generator-api

gcloud compute network-endpoint-groups create datadog-cspm-frontend-neg \
  --region=$GCP_REGION \
  --network-endpoint-type=serverless \
  --cloud-run-service=datadog-cspm-report-generator

# 2. Create Backend Services
gcloud compute backend-services create datadog-cspm-backend-service \
  --global \
  --load-balancing-scheme=EXTERNAL_MANAGED

gcloud compute backend-services add-backend datadog-cspm-backend-service \
  --global \
  --network-endpoint-group=datadog-cspm-backend-neg \
  --network-endpoint-group-region=$GCP_REGION

gcloud compute backend-services create datadog-cspm-frontend-service \
  --global \
  --load-balancing-scheme=EXTERNAL_MANAGED

gcloud compute backend-services add-backend datadog-cspm-frontend-service \
  --global \
  --network-endpoint-group=datadog-cspm-frontend-neg \
  --network-endpoint-group-region=$GCP_REGION

# 3. Create URL Map with Path Matchers
gcloud compute url-maps create datadog-cspm-url-map \
  --default-service=datadog-cspm-frontend-service

gcloud compute url-maps add-path-matcher datadog-cspm-url-map \
  --path-matcher-name=api-matcher \
  --default-service=datadog-cspm-backend-service \
  --new-hosts=datadog-cspm-report-generator-api.platform-engineering-demo.dev

gcloud compute url-maps add-path-matcher datadog-cspm-url-map \
  --path-matcher-name=frontend-matcher \
  --default-service=datadog-cspm-frontend-service \
  --new-hosts=datadog-cspm-report-generator.platform-engineering-demo.dev

# 4. Create SSL Certificate
gcloud compute ssl-certificates create datadog-cspm-cert \
  --domains=datadog-cspm-report-generator.platform-engineering-demo.dev,datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --global

# 5. Create HTTPS Proxy and Forwarding Rule
gcloud compute target-https-proxies create datadog-cspm-https-proxy \
  --url-map=datadog-cspm-url-map \
  --ssl-certificates=datadog-cspm-cert

gcloud compute addresses create datadog-cspm-ip \
  --ip-version=IPV4 \
  --global

STATIC_IP=$(gcloud compute addresses describe datadog-cspm-ip --global --format='value(address)')

gcloud compute forwarding-rules create datadog-cspm-https-rule \
  --address=datadog-cspm-ip \
  --global \
  --target-https-proxy=datadog-cspm-https-proxy \
  --ports=443

echo "✅ Static IP for DNS: $STATIC_IP"
```

### Configure DNS (5 minutes)

Add these A records to your DNS for `platform-engineering-demo.dev`:

```
datadog-cspm-report-generator.platform-engineering-demo.dev      A  <STATIC_IP>
datadog-cspm-report-generator-api.platform-engineering-demo.dev  A  <STATIC_IP>
```

### Verify Deployment (2 minutes)

```bash
# Wait for DNS propagation (1-5 minutes)
dig datadog-cspm-report-generator.platform-engineering-demo.dev

# Test health endpoints
curl https://datadog-cspm-report-generator-api.platform-engineering-demo.dev/health
# Expected: {"status":"healthy","timestamp":"..."}

curl https://datadog-cspm-report-generator.platform-engineering-demo.dev/health
# Expected: healthy

# Check SSL certificate status (may take 15-60 minutes to provision)
gcloud compute ssl-certificates describe datadog-cspm-cert --global
# Status should eventually be: ACTIVE
```

---

## 🎯 Access Your Application

Once deployment is complete:

- 🌐 **Frontend Application:** https://datadog-cspm-report-generator.platform-engineering-demo.dev
- 🔌 **Backend API:** https://datadog-cspm-report-generator-api.platform-engineering-demo.dev
- 🏥 **Frontend Health:** https://datadog-cspm-report-generator.platform-engineering-demo.dev/health
- 🏥 **Backend Health:** https://datadog-cspm-report-generator-api.platform-engineering-demo.dev/health

---

## 📊 Architecture Overview

```
Internet
    │
    ▼
┌─────────────────────────────────┐
│ GCP Application Load Balancer   │
│ Static IP: <your-static-ip>     │
│ SSL Certificate (Managed)        │
└────────────┬────────────────────┘
             │
       ┌─────┴─────┐
       │           │
       ▼           ▼
┌──────────────┐  ┌──────────────────┐
│  Frontend    │  │  Backend API     │
│  Cloud Run   │  │  Cloud Run       │
├──────────────┤  ├──────────────────┤
│ Service:     │  │ Service:         │
│ datadog-cspm-│  │ datadog-cspm-    │
│ report-      │  │ report-generator │
│ generator    │  │ -api             │
├──────────────┤  ├──────────────────┤
│ React + Vite │  │ Node.js/Express  │
│ Nginx        │  │                  │
│ 256Mi/1 CPU  │  │ 512Mi/1 CPU      │
└──────────────┘  └────────┬─────────┘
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

---

## 🔒 Security Features

### ✅ Implemented Security

1. **API Key Protection**
   - All keys stored in Google Secret Manager
   - Backend proxies all Datadog API calls
   - No credentials exposed in browser

2. **CORS Configuration**
   - Strict origin validation
   - Only allows: `https://datadog-cspm-report-generator.platform-engineering-demo.dev`
   - Credentials support for authenticated requests

3. **SSL/TLS Encryption**
   - Google-managed SSL certificates
   - Automatic renewal
   - HTTPS-only (HTTP redirects to HTTPS)

4. **XSS Protection**
   - DOMPurify sanitization
   - Content Security Policy headers
   - XSS-Protection headers

5. **Error Handling**
   - Custom error classes
   - Error boundaries
   - User-friendly error messages
   - Comprehensive logging

---

## 📈 Monitoring & Operations

### View Logs

```bash
# Backend logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator-api" --limit 50

# Frontend logs
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator" --limit 50

# Follow logs in real-time
gcloud alpha logging tail "resource.type=cloud_run_revision"
```

### Set Up Monitoring

```bash
# Frontend uptime check
gcloud monitoring uptime create datadog-cspm-frontend-check \
  --resource-type=uptime-url \
  --host=datadog-cspm-report-generator.platform-engineering-demo.dev \
  --path=/health

# Backend uptime check
gcloud monitoring uptime create datadog-cspm-backend-check \
  --resource-type=uptime-url \
  --host=datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --path=/health
```

---

## 💰 Cost Optimization

### Current Configuration

- **Scaling:** 0-10 instances per service (scales to zero)
- **Memory:** 256Mi (frontend), 512Mi (backend)
- **CPU:** 1 per service
- **Concurrency:** Default (80 requests/instance)

### Estimated Monthly Cost (Low Traffic)

- Cloud Run: $0-10 (generous free tier)
- Load Balancer: $18-20 (forwarding rules)
- Cloud Build: $0-5 (minimal builds)
- Secret Manager: <$1
- **Total:** ~$20-35/month

---

## 🔄 Updating Services

### Update Backend

```bash
gcloud run deploy datadog-cspm-report-generator-api \
  --source . \
  --dockerfile Dockerfile.backend \
  --region=$GCP_REGION
```

### Update Frontend

```bash
gcloud run deploy datadog-cspm-report-generator \
  --source . \
  --dockerfile Dockerfile.frontend \
  --build-arg VITE_BACKEND_URL=https://datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --region=$GCP_REGION
```

### Rollback

```bash
# List revisions
gcloud run revisions list --service=datadog-cspm-report-generator-api --region=$GCP_REGION

# Rollback to specific revision
gcloud run services update-traffic datadog-cspm-report-generator-api \
  --to-revisions=<REVISION_NAME>=100 \
  --region=$GCP_REGION
```

---

## 📚 Complete Documentation

| Document | Description |
|----------|-------------|
| **[Full Deployment Guide](./docs/deployment/CLOUD_RUN_ALB_DEPLOYMENT.md)** | Complete step-by-step ALB setup |
| **[Quick Deploy Guide](./docs/deployment/QUICK_DEPLOY.md)** | Fast-track deployment |
| **[Deployment Index](./docs/deployment/README.md)** | All deployment docs |
| **[Deployment Summary](./docs/deployment/DEPLOYMENT_SUMMARY.md)** | Configuration details |
| **[Security Fixes](./SECURITY_FIXES_COMPLETE.md)** | Security improvements |
| **[Main README](./README.md)** | Project overview |

---

## ❓ Troubleshooting

### SSL Certificate Pending
SSL certificates can take 15-60 minutes to provision. Check:
```bash
gcloud compute ssl-certificates describe datadog-cspm-cert --global
```

### 502 Bad Gateway
Check if services are healthy:
```bash
gcloud run services list --platform=managed --region=$GCP_REGION
```

### CORS Errors
Verify backend FRONTEND_URL:
```bash
gcloud run services describe datadog-cspm-report-generator-api \
  --region=$GCP_REGION \
  --format='value(spec.template.spec.containers[0].env)'
```

For more troubleshooting, see [Troubleshooting Guide](./docs/deployment/CLOUD_RUN_ALB_DEPLOYMENT.md#troubleshooting).

---

## ✅ Pre-Deployment Checklist

- [ ] GCP project created and selected
- [ ] gcloud CLI installed and authenticated
- [ ] Environment variables exported
- [ ] Secrets created in Secret Manager
- [ ] IAM permissions granted for secrets
- [ ] Deployment script reviewed
- [ ] Domain `platform-engineering-demo.dev` ready for DNS changes

## ✅ Post-Deployment Checklist

- [ ] Both services deployed successfully
- [ ] Load Balancer configured
- [ ] SSL certificate created (may be pending)
- [ ] DNS A records added
- [ ] Health endpoints responding
- [ ] Frontend accessible via public URL
- [ ] Backend API accessible via public URL
- [ ] Monitoring and logging configured
- [ ] Team notified of new URLs

---

## 🎉 Ready to Deploy!

All configuration files have been updated for your Cloud Run deployment with:

✅ Correct service names  
✅ Custom domain URLs  
✅ ALB architecture  
✅ Security best practices  
✅ Comprehensive documentation  

**Total deployment time:** ~30-45 minutes (including ALB and SSL setup)

---

**Next Step:** Run `./deploy-cloud-run.sh` to begin deployment!

For questions or issues, refer to the documentation or contact the platform engineering team.

---

**Last Updated:** November 15, 2025  
**Version:** 1.0.0  
**Status:** READY FOR PRODUCTION DEPLOYMENT


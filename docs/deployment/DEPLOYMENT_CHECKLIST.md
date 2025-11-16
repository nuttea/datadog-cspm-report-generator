# Cloud Run Deployment Checklist

**Target:** `datadog-cspm-report-generator` and `datadog-cspm-report-generator-api`  
**Domain:** `platform-engineering-demo.dev`  
**Status:** Ready for Deployment

---

## Pre-Deployment Checklist

### ✅ Environment Setup

- [ ] GCP Project ID set: `export GCP_PROJECT_ID="your-project-id"`
- [ ] GCP Region set: `export GCP_REGION="us-central1"`
- [ ] Domain base set: `export DOMAIN_BASE="platform-engineering-demo.dev"`
- [ ] gcloud CLI installed and authenticated
- [ ] Docker installed (optional, for local testing)

### ✅ Secrets Management

- [ ] DD_API_KEY created in Google Secret Manager
- [ ] DD_APP_KEY created in Google Secret Manager
- [ ] GEMINI_API_KEY created in Google Secret Manager
- [ ] IAM bindings set for Cloud Run service account
- [ ] Secrets verified: `gcloud secrets list`

### ✅ Code Verification

- [ ] All linter errors fixed
- [ ] Local development working (`npm run dev:all`)
- [ ] Frontend loading at `http://localhost:3001`
- [ ] Backend running at `http://localhost:3002`
- [ ] Health checks responding
- [ ] Deployment script is executable: `chmod +x deploy-cloud-run.sh`

---

## Deployment Steps

### Step 1: Deploy Cloud Run Services (10-15 minutes)

```bash
# Run deployment script
./deploy-cloud-run.sh
```

**Expected Output:**
```
✓ Using Project: your-project-id
✓ Region: us-central1
✓ Backend Service: datadog-cspm-report-generator-api
✓ Frontend Service: datadog-cspm-report-generator
✓ Public Backend URL: https://datadog-cspm-report-generator-api.platform-engineering-demo.dev
✓ Public Frontend URL: https://datadog-cspm-report-generator.platform-engineering-demo.dev

✓ Backend deployed at: https://datadog-cspm-report-generator-api-xxxx.run.app
✓ Frontend deployed at: https://datadog-cspm-report-generator-xxxx.run.app
```

**Verification:**
- [ ] Backend service deployed successfully
- [ ] Frontend service deployed successfully
- [ ] Both services show as "READY" in Cloud Run console
- [ ] Internal URLs responding to health checks

---

### Step 2: Configure Load Balancer (10-15 minutes)

#### 2.1 Create Serverless NEGs

```bash
# Backend NEG
gcloud compute network-endpoint-groups create datadog-cspm-backend-neg \
  --region=$GCP_REGION \
  --network-endpoint-type=serverless \
  --cloud-run-service=datadog-cspm-report-generator-api

# Frontend NEG
gcloud compute network-endpoint-groups create datadog-cspm-frontend-neg \
  --region=$GCP_REGION \
  --network-endpoint-type=serverless \
  --cloud-run-service=datadog-cspm-report-generator
```

**Verification:**
- [ ] Backend NEG created
- [ ] Frontend NEG created
- [ ] NEGs visible in Console: Compute Engine > Network endpoint groups

#### 2.2 Create Backend Services

```bash
# Backend service
gcloud compute backend-services create datadog-cspm-backend-service \
  --global \
  --load-balancing-scheme=EXTERNAL_MANAGED

gcloud compute backend-services add-backend datadog-cspm-backend-service \
  --global \
  --network-endpoint-group=datadog-cspm-backend-neg \
  --network-endpoint-group-region=$GCP_REGION

# Frontend service
gcloud compute backend-services create datadog-cspm-frontend-service \
  --global \
  --load-balancing-scheme=EXTERNAL_MANAGED

gcloud compute backend-services add-backend datadog-cspm-frontend-service \
  --global \
  --network-endpoint-group=datadog-cspm-frontend-neg \
  --network-endpoint-group-region=$GCP_REGION
```

**Verification:**
- [ ] Backend service created
- [ ] Frontend service created
- [ ] NEGs added to backend services
- [ ] Services visible in Console: Network Services > Load balancing > Backend services

#### 2.3 Create URL Map

```bash
# Create URL map with default service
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

**Verification:**
- [ ] URL map created
- [ ] API path matcher added
- [ ] Frontend path matcher added
- [ ] URL map visible in Console: Network Services > Load balancing > URL maps

#### 2.4 Create SSL Certificate

```bash
gcloud compute ssl-certificates create datadog-cspm-cert \
  --domains=datadog-cspm-report-generator.platform-engineering-demo.dev,datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --global
```

**Verification:**
- [ ] SSL certificate created
- [ ] Status: PROVISIONING (will become ACTIVE after DNS is configured)
- [ ] Certificate visible in Console: Network Services > Load balancing > Certificates

#### 2.5 Create HTTPS Proxy and Forwarding Rule

```bash
# Create HTTPS proxy
gcloud compute target-https-proxies create datadog-cspm-https-proxy \
  --url-map=datadog-cspm-url-map \
  --ssl-certificates=datadog-cspm-cert

# Reserve static IP
gcloud compute addresses create datadog-cspm-ip \
  --ip-version=IPV4 \
  --global

# Get the static IP
STATIC_IP=$(gcloud compute addresses describe datadog-cspm-ip --global --format='value(address)')
echo "Static IP: $STATIC_IP"

# Create forwarding rule
gcloud compute forwarding-rules create datadog-cspm-https-rule \
  --address=datadog-cspm-ip \
  --global \
  --target-https-proxy=datadog-cspm-https-proxy \
  --ports=443
```

**Verification:**
- [ ] HTTPS proxy created
- [ ] Static IP reserved
- [ ] Static IP noted for DNS: __________________
- [ ] Forwarding rule created
- [ ] Forwarding rule visible in Console: Network Services > Load balancing > Forwarding rules

---

### Step 3: Configure DNS (5 minutes)

Add these A records to your DNS for `platform-engineering-demo.dev`:

```
Record Type: A
Host: datadog-cspm-report-generator
Points to: <STATIC_IP from Step 2.5>
TTL: 300 (or default)

Record Type: A
Host: datadog-cspm-report-generator-api
Points to: <STATIC_IP from Step 2.5>
TTL: 300 (or default)
```

**Verification:**
- [ ] DNS records added
- [ ] DNS propagation verified: `dig datadog-cspm-report-generator.platform-engineering-demo.dev`
- [ ] DNS propagation verified: `dig datadog-cspm-report-generator-api.platform-engineering-demo.dev`
- [ ] Both return the static IP

---

### Step 4: Wait for SSL Certificate (15-60 minutes)

```bash
# Check SSL certificate status
watch gcloud compute ssl-certificates describe datadog-cspm-cert --global --format='value(managed.status)'
```

**Expected Status Progression:**
1. PROVISIONING → PENDING_AUTHORIZATION → ACTIVE

**Verification:**
- [ ] SSL certificate status: ACTIVE
- [ ] Certificate visible in browser (no warnings)

---

### Step 5: Verify Deployment (5 minutes)

#### Health Checks

```bash
# Frontend health
curl https://datadog-cspm-report-generator.platform-engineering-demo.dev/health
# Expected: "healthy"

# Backend health
curl https://datadog-cspm-report-generator-api.platform-engineering-demo.dev/health
# Expected: {"status":"healthy","timestamp":"..."}
```

**Verification:**
- [ ] Frontend health check passes
- [ ] Backend health check passes
- [ ] No SSL warnings in browser
- [ ] HTTPS redirects working

#### Functional Testing

```bash
# Open frontend in browser
open https://datadog-cspm-report-generator.platform-engineering-demo.dev
```

**Manual Tests:**
- [ ] Page loads without errors
- [ ] SCG JWD theme visible
- [ ] Region selector works
- [ ] "Fetch Findings for Preview" button visible
- [ ] Click "Fetch Findings for Preview" (with or without custom keys)
- [ ] Findings table displays
- [ ] "Generate Report" button appears
- [ ] Click "Generate Report"
- [ ] AI enrichment progress shows
- [ ] Report displays with proper formatting
- [ ] "Download as PDF" button works
- [ ] PDF downloads successfully
- [ ] PDF opens and displays all content

---

## Post-Deployment Setup

### Step 6: Configure Monitoring (5 minutes)

```bash
# Frontend uptime check
gcloud monitoring uptime create datadog-cspm-frontend-check \
  --resource-type=uptime-url \
  --host=datadog-cspm-report-generator.platform-engineering-demo.dev \
  --path=/health \
  --check-interval=60 \
  --timeout=10

# Backend uptime check
gcloud monitoring uptime create datadog-cspm-backend-check \
  --resource-type=uptime-url \
  --host=datadog-cspm-report-generator-api.platform-engineering-demo.dev \
  --path=/health \
  --check-interval=60 \
  --timeout=10
```

**Verification:**
- [ ] Frontend uptime check created
- [ ] Backend uptime check created
- [ ] Checks visible in Cloud Monitoring console
- [ ] Initial check results show "UP"

### Step 7: Set Up Alerting (Optional)

```bash
# Create alert policy for service errors
gcloud alpha monitoring policies create \
  --notification-channels=CHANNEL_ID \
  --display-name="CSPM Report Generator - Service Errors" \
  --condition-display-name="High Error Rate" \
  --condition-threshold-value=5 \
  --condition-threshold-duration=60s
```

**Verification:**
- [ ] Alert policy created
- [ ] Notification channels configured
- [ ] Test alert sent and received

---

## Documentation

### Update Documentation

- [ ] Record static IP in documentation
- [ ] Update team runbook with new URLs
- [ ] Share deployment details with team
- [ ] Update monitoring dashboards

### Team Communication

- [ ] Notify team of new frontend URL
- [ ] Notify team of new backend URL
- [ ] Share deployment documentation
- [ ] Schedule demo/training if needed

---

## Rollback Plan

### If Issues Occur

```bash
# Rollback backend to previous revision
gcloud run revisions list --service=datadog-cspm-report-generator-api --region=$GCP_REGION
gcloud run services update-traffic datadog-cspm-report-generator-api \
  --to-revisions=PREVIOUS_REVISION=100 \
  --region=$GCP_REGION

# Rollback frontend to previous revision
gcloud run revisions list --service=datadog-cspm-report-generator --region=$GCP_REGION
gcloud run services update-traffic datadog-cspm-report-generator \
  --to-revisions=PREVIOUS_REVISION=100 \
  --region=$GCP_REGION
```

**Rollback Verification:**
- [ ] Previous revisions identified
- [ ] Traffic routed to stable version
- [ ] Application working as expected
- [ ] Incident documented for review

---

## Success Criteria

### All of the Following Must Be True

- [x] Both Cloud Run services deployed and healthy
- [x] Application Load Balancer configured
- [x] SSL certificates ACTIVE and valid
- [x] DNS records configured and propagated
- [x] Frontend accessible via public URL
- [x] Backend accessible via public URL
- [x] Health checks passing
- [x] CORS configuration working
- [x] API keys protected in Secret Manager
- [x] Monitoring and alerting configured
- [x] Team notified and documentation updated
- [x] Functional tests passing

---

## Deployment Complete!

**Frontend URL:** https://datadog-cspm-report-generator.platform-engineering-demo.dev  
**Backend URL:** https://datadog-cspm-report-generator-api.platform-engineering-demo.dev  
**Deployment Date:** ___________________  
**Deployed By:** ___________________  
**Static IP:** ___________________

---

## Maintenance Commands

### View Logs
```bash
# Backend
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator-api" --limit 50

# Frontend
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator" --limit 50
```

### Update Services
```bash
# Backend
gcloud run deploy datadog-cspm-report-generator-api --source . --dockerfile Dockerfile.backend --region=$GCP_REGION

# Frontend
gcloud run deploy datadog-cspm-report-generator --source . --dockerfile Dockerfile.frontend --build-arg VITE_BACKEND_URL=https://datadog-cspm-report-generator-api.platform-engineering-demo.dev --region=$GCP_REGION
```

### Check Service Status
```bash
gcloud run services list --platform=managed --region=$GCP_REGION
```

---

**For detailed guides, see:**
- [Full Deployment Guide](./CLOUD_RUN_ALB_DEPLOYMENT.md)
- [Quick Deploy Guide](./QUICK_DEPLOY.md)
- [Deployment README](./README.md)


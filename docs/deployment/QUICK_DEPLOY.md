# Quick Deployment Guide

**Target:** Google Cloud Run with ALB  
**Time to Deploy:** ~15-20 minutes (excluding SSL certificate provisioning)

## Quick Start

### 1. Prerequisites (5 minutes)

```bash
# Set environment variables
export GCP_PROJECT_ID="your-project-id"
export GCP_REGION="us-central1"
export DOMAIN_BASE="platform-engineering-demo.dev"

# Verify gcloud is installed and configured
gcloud auth list
gcloud config set project $GCP_PROJECT_ID
```

### 2. Create Secrets (2 minutes)

```bash
# Create secrets in one go
echo -n "YOUR_DD_API_KEY" | gcloud secrets create DD_API_KEY --data-file=-
echo -n "YOUR_DD_APP_KEY" | gcloud secrets create DD_APP_KEY --data-file=-
echo -n "YOUR_GEMINI_KEY" | gcloud secrets create GEMINI_API_KEY --data-file=-

# Grant access
PROJECT_NUMBER=$(gcloud projects describe $GCP_PROJECT_ID --format='value(projectNumber)')
for SECRET in DD_API_KEY DD_APP_KEY GEMINI_API_KEY; do
  gcloud secrets add-iam-policy-binding $SECRET \
    --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
    --role="roles/secretmanager.secretAccessor"
done
```

### 3. Deploy Services (10-15 minutes)

```bash
# Run the deployment script
chmod +x deploy-cloud-run.sh
./deploy-cloud-run.sh
```

The script will:
- ✅ Enable required APIs
- ✅ Deploy backend service: `datadog-cspm-report-generator-api`
- ✅ Deploy frontend service: `datadog-cspm-report-generator`
- ✅ Configure environment variables and CORS

### 4. Configure Load Balancer (5-10 minutes)

```bash
# Backend NEG
gcloud compute network-endpoint-groups create datadog-cspm-backend-neg \
  --region=$GCP_REGION \
  --network-endpoint-type=serverless \
  --cloud-run-service=datadog-cspm-report-generator-api

gcloud compute backend-services create datadog-cspm-backend-service \
  --global \
  --load-balancing-scheme=EXTERNAL_MANAGED

gcloud compute backend-services add-backend datadog-cspm-backend-service \
  --global \
  --network-endpoint-group=datadog-cspm-backend-neg \
  --network-endpoint-group-region=$GCP_REGION

# Frontend NEG
gcloud compute network-endpoint-groups create datadog-cspm-frontend-neg \
  --region=$GCP_REGION \
  --network-endpoint-type=serverless \
  --cloud-run-service=datadog-cspm-report-generator

gcloud compute backend-services create datadog-cspm-frontend-service \
  --global \
  --load-balancing-scheme=EXTERNAL_MANAGED

gcloud compute backend-services add-backend datadog-cspm-frontend-service \
  --global \
  --network-endpoint-group=datadog-cspm-frontend-neg \
  --network-endpoint-group-region=$GCP_REGION

# URL Map
gcloud compute url-maps create datadog-cspm-url-map \
  --default-service=datadog-cspm-frontend-service

gcloud compute url-maps add-path-matcher datadog-cspm-url-map \
  --path-matcher-name=api-matcher \
  --default-service=datadog-cspm-backend-service \
  --new-hosts=datadog-cspm-report-generator-api.$DOMAIN_BASE

gcloud compute url-maps add-path-matcher datadog-cspm-url-map \
  --path-matcher-name=frontend-matcher \
  --default-service=datadog-cspm-frontend-service \
  --new-hosts=datadog-cspm-report-generator.$DOMAIN_BASE

# SSL Certificate
gcloud compute ssl-certificates create datadog-cspm-cert \
  --domains=datadog-cspm-report-generator.$DOMAIN_BASE,datadog-cspm-report-generator-api.$DOMAIN_BASE \
  --global

# Target Proxy and Forwarding Rule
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

echo "✅ Static IP: $STATIC_IP"
echo "📝 Add DNS A records for:"
echo "   datadog-cspm-report-generator.$DOMAIN_BASE -> $STATIC_IP"
echo "   datadog-cspm-report-generator-api.$DOMAIN_BASE -> $STATIC_IP"
```

### 5. Configure DNS

Add these A records to your DNS:

```
datadog-cspm-report-generator.platform-engineering-demo.dev      A  <STATIC_IP>
datadog-cspm-report-generator-api.platform-engineering-demo.dev  A  <STATIC_IP>
```

### 6. Verify (2 minutes)

```bash
# Wait for DNS propagation (1-5 minutes)
dig datadog-cspm-report-generator.platform-engineering-demo.dev

# Test endpoints
curl https://datadog-cspm-report-generator-api.platform-engineering-demo.dev/health
curl https://datadog-cspm-report-generator.platform-engineering-demo.dev/health

# Check SSL certificate status (may take 15-60 minutes)
gcloud compute ssl-certificates describe datadog-cspm-cert --global
```

## Access Your Application

🎉 **Frontend:** https://datadog-cspm-report-generator.platform-engineering-demo.dev

🎉 **Backend API:** https://datadog-cspm-report-generator-api.platform-engineering-demo.dev

## Troubleshooting

### SSL Certificate Pending

SSL certificates can take 15-60 minutes to provision. Check status:

```bash
gcloud compute ssl-certificates describe datadog-cspm-cert --global
```

### 502 Bad Gateway

Check Cloud Run services are healthy:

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

## Next Steps

- 📊 [Set up monitoring](./CLOUD_RUN_ALB_DEPLOYMENT.md#monitoring-and-logging)
- 🔄 [Configure CI/CD](#)
- 📈 [Optimize costs](./CLOUD_RUN_ALB_DEPLOYMENT.md#cost-optimization)

---

**Need help?** See the [full deployment guide](./CLOUD_RUN_ALB_DEPLOYMENT.md)


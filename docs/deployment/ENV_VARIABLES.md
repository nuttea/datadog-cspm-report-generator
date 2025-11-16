# Environment Variables Reference

## Overview

This document describes all environment variables used by the deployment script and the application.

---

## Deployment Script Variables

These variables are used by `deploy-cloud-run.sh` and can be set in a `.env` file or exported in your shell.

### Required Variables

| Variable | Description | Example | Required |
|----------|-------------|---------|----------|
| `GCP_PROJECT_ID` | Your GCP Project ID | `my-gcp-project` | ✅ Yes |
| `GCP_REGION` | GCP region for deployment | `us-central1` | No (defaults to `us-central1`) |
| `DOMAIN_BASE` | Base domain for services | `platform-engineering-demo.dev` | No (defaults to `platform-engineering-demo.dev`) |

### How to Set Deployment Variables

#### Option 1: Using .env file (Recommended)

```bash
# Copy the example file
cp .env.deployment.example .env

# Edit .env and fill in your values
# The deployment script will automatically load it
```

Your `.env` file:
```bash
GCP_PROJECT_ID=my-gcp-project
GCP_REGION=us-central1
DOMAIN_BASE=platform-engineering-demo.dev
```

#### Option 2: Export in shell

```bash
export GCP_PROJECT_ID="my-gcp-project"
export GCP_REGION="us-central1"
export DOMAIN_BASE="platform-engineering-demo.dev"
```

#### Option 3: Inline with command

```bash
GCP_PROJECT_ID=my-gcp-project ./deploy-cloud-run.sh
```

---

## Application Environment Variables

### Backend Service (Cloud Run)

These are automatically configured by the deployment script:

| Variable | Description | Set By | Source |
|----------|-------------|--------|--------|
| `NODE_ENV` | Environment mode | Deployment script | `production` |
| `PORT` | Server port | Cloud Run | `8080` |
| `FRONTEND_URL` | Frontend origin for CORS | Deployment script | Public frontend URL |
| `DD_API_KEY` | Datadog API key | Secret Manager | Google Secret Manager |
| `DD_APP_KEY` | Datadog APP key | Secret Manager | Google Secret Manager |
| `GEMINI_API_KEY` | Google Gemini API key | Secret Manager | Google Secret Manager |

### Frontend Service (Cloud Run)

These are baked into the build:

| Variable | Description | Set By | Source |
|----------|-------------|--------|--------|
| `VITE_BACKEND_URL` | Backend API URL | Build argument | Public backend URL |

---

## Secret Manager Setup

### Creating Secrets

```bash
# Datadog API Key
echo -n "your-dd-api-key" | gcloud secrets create DD_API_KEY \
  --project=$GCP_PROJECT_ID \
  --data-file=-

# Datadog APP Key
echo -n "your-dd-app-key" | gcloud secrets create DD_APP_KEY \
  --project=$GCP_PROJECT_ID \
  --data-file=-

# Google Gemini API Key
echo -n "your-gemini-key" | gcloud secrets create GEMINI_API_KEY \
  --project=$GCP_PROJECT_ID \
  --data-file=-
```

### Granting Access

```bash
# Get project number
PROJECT_NUMBER=$(gcloud projects describe $GCP_PROJECT_ID --format='value(projectNumber)')

# Grant Cloud Run service account access to secrets
for SECRET in DD_API_KEY DD_APP_KEY GEMINI_API_KEY; do
  gcloud secrets add-iam-policy-binding $SECRET \
    --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
    --role="roles/secretmanager.secretAccessor"
done
```

### Verifying Secrets

```bash
# List all secrets
gcloud secrets list --project=$GCP_PROJECT_ID

# View secret metadata (not the value)
gcloud secrets describe DD_API_KEY --project=$GCP_PROJECT_ID

# Check IAM permissions
gcloud secrets get-iam-policy DD_API_KEY --project=$GCP_PROJECT_ID
```

---

## Local Development Variables

For local development (see `.env.example`):

| Variable | Description | Required |
|----------|-------------|----------|
| `DD_API_KEY` | Datadog API key | Yes |
| `DD_APP_KEY` | Datadog APP key | Yes |
| `GEMINI_API_KEY` | Google Gemini API key | Yes |
| `BACKEND_PORT` | Backend server port | No (default: 3002) |
| `FRONTEND_URL` | Frontend URL for CORS | No (default: http://localhost:3001) |

---

## Variable Precedence

The order of precedence for environment variables:

1. **Inline with command** (highest priority)
   ```bash
   GCP_PROJECT_ID=override ./deploy-cloud-run.sh
   ```

2. **Exported in shell**
   ```bash
   export GCP_PROJECT_ID=my-project
   ```

3. **From .env file**
   ```bash
   # .env file is loaded by deploy-cloud-run.sh
   ```

4. **Default values** (lowest priority)
   ```bash
   GCP_REGION=us-central1  # default if not set
   ```

---

## Security Best Practices

### ✅ DO

- ✅ Store production secrets in Google Secret Manager
- ✅ Use `.env` file for deployment configuration (non-sensitive)
- ✅ Add `.env` to `.gitignore`
- ✅ Rotate API keys regularly
- ✅ Use service accounts with minimal permissions
- ✅ Use Secret Manager IAM bindings for access control

### ❌ DON'T

- ❌ Never commit `.env` files with real credentials
- ❌ Don't put secrets in deployment script
- ❌ Don't share API keys in plain text
- ❌ Don't use production keys for local development
- ❌ Don't store secrets in environment variables in Cloud Run (use Secret Manager)

---

## Troubleshooting

### Issue: "GCP_PROJECT_ID environment variable not set"

**Solution:**
```bash
# Option 1: Set in .env file
echo "GCP_PROJECT_ID=your-project-id" > .env

# Option 2: Export in shell
export GCP_PROJECT_ID="your-project-id"
```

### Issue: "Permission denied when accessing secrets"

**Solution:**
```bash
# Grant access to Cloud Run service account
PROJECT_NUMBER=$(gcloud projects describe $GCP_PROJECT_ID --format='value(projectNumber)')
gcloud secrets add-iam-policy-binding DD_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### Issue: ".env file not being loaded"

**Solution:**
```bash
# Verify .env file exists in project root
ls -la .env

# Check file format (no Windows line endings)
file .env

# Ensure variables are exported correctly
cat .env | grep -v '^#' | xargs
```

### Issue: "Backend can't access Datadog API"

**Solution:**
```bash
# Verify secrets exist
gcloud secrets list --filter="name:(DD_API_KEY OR DD_APP_KEY)"

# Check Cloud Run environment variables
gcloud run services describe datadog-cspm-report-generator-api \
  --region=$GCP_REGION \
  --format='value(spec.template.spec.containers[0].env)'

# View logs for errors
gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator-api" --limit 20
```

---

## Examples

### Complete .env File

```bash
# Deployment Configuration
GCP_PROJECT_ID=my-company-prod
GCP_REGION=us-central1
DOMAIN_BASE=platform-engineering-demo.dev
```

### Complete Local Development .env File

```bash
# Datadog API Credentials
DD_API_KEY=abc123...
DD_APP_KEY=xyz789...

# Google Gemini AI API Key
GEMINI_API_KEY=gemini-key-123...

# Backend Configuration
BACKEND_PORT=3002
FRONTEND_URL=http://localhost:3001
```

---

## Reference

- [Google Cloud Secret Manager](https://cloud.google.com/secret-manager/docs)
- [Cloud Run Environment Variables](https://cloud.google.com/run/docs/configuring/environment-variables)
- [Datadog API Keys](https://docs.datadoghq.com/account_management/api-app-keys/)
- [Google AI Studio](https://aistudio.google.com/app/apikey)

---

**Last Updated:** November 15, 2025


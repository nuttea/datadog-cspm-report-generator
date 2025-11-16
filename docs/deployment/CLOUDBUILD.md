# Cloud Build Configuration

**Date:** November 15, 2025  
**Status:** Production Ready

---

## Overview

This project uses Google Cloud Build to build Docker images for both backend and frontend services. The build configurations are defined in separate YAML files for clarity and maintainability.

---

## Build Configuration Files

### 1. `cloudbuild-backend.yaml`

Builds the backend Node.js/Express service.

**Features:**
- Uses `Dockerfile.backend`
- Tags images with both `latest` and `$BUILD_ID`
- Optimized for fast builds (N1_HIGHCPU_8)
- 10-minute timeout

**Usage:**
```bash
gcloud builds submit \
  --config cloudbuild-backend.yaml \
  --project=YOUR_PROJECT_ID \
  .
```

**Output Images:**
- `gcr.io/PROJECT_ID/datadog-cspm-report-generator-api:latest`
- `gcr.io/PROJECT_ID/datadog-cspm-report-generator-api:BUILD_ID`

### 2. `cloudbuild-frontend.yaml`

Builds the frontend React/Vite application with Nginx.

**Features:**
- Uses `Dockerfile.frontend`
- Accepts `_BACKEND_URL` substitution for build-time configuration
- Tags images with both `latest` and `$BUILD_ID`
- Optimized for fast builds (N1_HIGHCPU_8)
- 10-minute timeout

**Usage:**
```bash
gcloud builds submit \
  --config cloudbuild-frontend.yaml \
  --substitutions=_BACKEND_URL=https://your-backend-url.com \
  --project=YOUR_PROJECT_ID \
  .
```

**Output Images:**
- `gcr.io/PROJECT_ID/datadog-cspm-report-generator:latest`
- `gcr.io/PROJECT_ID/datadog-cspm-report-generator:BUILD_ID`

---

## Configuration Structure

### Backend Configuration

```yaml
steps:
  - name: 'gcr.io/cloud-builders/docker'
    args:
      - 'build'
      - '-t'
      - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator-api:latest'
      - '-t'
      - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator-api:$BUILD_ID'
      - '-f'
      - 'Dockerfile.backend'
      - '.'

images:
  - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator-api:latest'
  - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator-api:$BUILD_ID'

options:
  logging: CLOUD_LOGGING_ONLY
  machineType: 'N1_HIGHCPU_8'

timeout: '600s'
```

### Frontend Configuration

```yaml
steps:
  - name: 'gcr.io/cloud-builders/docker'
    args:
      - 'build'
      - '-t'
      - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator:latest'
      - '-t'
      - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator:$BUILD_ID'
      - '-f'
      - 'Dockerfile.frontend'
      - '--build-arg'
      - 'VITE_BACKEND_URL=${_BACKEND_URL}'
      - '.'

images:
  - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator:latest'
  - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator:$BUILD_ID'

options:
  logging: CLOUD_LOGGING_ONLY
  machineType: 'N1_HIGHCPU_8'

timeout: '600s'

substitutions:
  _BACKEND_URL: 'https://datadog-cspm-report-generator-api.platform-engineering-demo.dev'
```

---

## Deployment Script Integration

The deployment script (`deploy-cloud-run.sh`) automatically uses these configuration files:

### Backend Build
```bash
gcloud builds submit \
    --config cloudbuild-backend.yaml \
    --project=$PROJECT_ID \
    .
```

### Frontend Build
```bash
gcloud builds submit \
    --config cloudbuild-frontend.yaml \
    --substitutions=_BACKEND_URL=$PUBLIC_BACKEND_URL \
    --project=$PROJECT_ID \
    .
```

---

## Build Options Explained

### Machine Type: `N1_HIGHCPU_8`

- **8 vCPUs, 7.2 GB memory**
- Optimized for CPU-intensive Docker builds
- Faster build times compared to default machine type
- Cost: ~$0.08 per build hour

**Alternative Options:**
- `E2_HIGHCPU_8` - Cheaper, slightly slower
- `N1_HIGHCPU_32` - Much faster, more expensive
- Default (unspecified) - 1 vCPU, slowest

### Logging: `CLOUD_LOGGING_ONLY`

- Logs stored in Cloud Logging only
- Faster than `GCS_ONLY` or `CLOUD_LOGGING_AND_GCS`
- Easier to query and monitor
- No additional GCS storage costs for logs

### Timeout: `600s` (10 minutes)

- Maximum build time allowed
- Default is 10 minutes if not specified
- Can be increased up to 24 hours (`86400s`)

---

## Substitutions

### Built-in Substitutions

Cloud Build provides these automatically:

| Variable | Description | Example |
|----------|-------------|---------|
| `$PROJECT_ID` | GCP Project ID | `my-project-123` |
| `$BUILD_ID` | Unique build identifier | `a1b2c3d4-e5f6-7890` |
| `$COMMIT_SHA` | Git commit SHA (if triggered from repo) | `abc123def456` |
| `$BRANCH_NAME` | Git branch name (if triggered from repo) | `main` |
| `$TAG_NAME` | Git tag (if triggered from tag) | `v1.0.0` |

### Custom Substitutions

You can define custom substitutions in two ways:

**1. In cloudbuild.yaml:**
```yaml
substitutions:
  _BACKEND_URL: 'https://default-url.com'
  _ENVIRONMENT: 'production'
```

**2. On the command line:**
```bash
gcloud builds submit \
  --config cloudbuild-frontend.yaml \
  --substitutions=_BACKEND_URL=https://custom-url.com,_ENVIRONMENT=staging
```

**Rules:**
- Custom substitutions must start with underscore (`_`)
- Built-in substitutions don't have underscore
- Command-line values override YAML defaults

---

## Image Tagging Strategy

### Dual Tagging

Each build creates two tags:

1. **`:latest`** - Always points to most recent build
   - Easy reference for deployments
   - Automatically updated on each build

2. **`:$BUILD_ID`** - Unique identifier for each build
   - Immutable reference
   - Enables rollbacks to specific builds
   - Useful for tracking and auditing

### Example Usage

```bash
# Deploy latest
gcloud run deploy my-service --image gcr.io/PROJECT_ID/my-service:latest

# Deploy specific build
gcloud run deploy my-service --image gcr.io/PROJECT_ID/my-service:a1b2c3d4

# Rollback to previous build
gcloud run deploy my-service --image gcr.io/PROJECT_ID/my-service:previous-build-id
```

---

## Local Testing

### Test Backend Build

```bash
# Using Cloud Build
gcloud builds submit \
  --config cloudbuild-backend.yaml \
  --project=YOUR_PROJECT_ID

# Using Docker locally
docker build -f Dockerfile.backend -t test-backend .
```

### Test Frontend Build

```bash
# Using Cloud Build
gcloud builds submit \
  --config cloudbuild-frontend.yaml \
  --substitutions=_BACKEND_URL=http://localhost:3002 \
  --project=YOUR_PROJECT_ID

# Using Docker locally
docker build -f Dockerfile.frontend --build-arg VITE_BACKEND_URL=http://localhost:3002 -t test-frontend .
```

---

## CI/CD Integration

### GitHub Actions

```yaml
name: Build and Deploy

on:
  push:
    branches: [ main ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Set up Cloud SDK
        uses: google-github-actions/setup-gcloud@v0
        with:
          service_account_key: ${{ secrets.GCP_SA_KEY }}
          project_id: ${{ secrets.GCP_PROJECT_ID }}
      
      - name: Build Backend
        run: |
          gcloud builds submit \
            --config cloudbuild-backend.yaml
      
      - name: Build Frontend
        run: |
          gcloud builds submit \
            --config cloudbuild-frontend.yaml \
            --substitutions=_BACKEND_URL=${{ secrets.BACKEND_URL }}
```

### Cloud Build Triggers

You can also set up automatic builds on Git events:

```bash
# Create trigger for backend on main branch push
gcloud builds triggers create github \
  --repo-name=your-repo \
  --repo-owner=your-org \
  --branch-pattern=^main$ \
  --build-config=cloudbuild-backend.yaml

# Create trigger for frontend on main branch push
gcloud builds triggers create github \
  --repo-name=your-repo \
  --repo-owner=your-org \
  --branch-pattern=^main$ \
  --build-config=cloudbuild-frontend.yaml \
  --substitutions=_BACKEND_URL=https://your-backend-url.com
```

---

## Monitoring Builds

### View Build Logs

```bash
# List recent builds
gcloud builds list --limit=10

# View specific build
gcloud builds describe BUILD_ID

# Stream logs
gcloud builds log BUILD_ID
```

### Cloud Console

View builds in the GCP Console:
- https://console.cloud.google.com/cloud-build/builds

---

## Troubleshooting

### Issue: Build Timeout

**Symptom:** Build fails after 10 minutes

**Solution:** Increase timeout
```yaml
timeout: '1200s'  # 20 minutes
```

### Issue: Out of Memory

**Symptom:** Docker build fails with OOM error

**Solution:** Use larger machine type
```yaml
options:
  machineType: 'E2_HIGHCPU_32'
```

### Issue: Substitution Not Working

**Symptom:** Build arg shows literal `${_BACKEND_URL}` instead of value

**Solution:** Ensure substitution is passed correctly
```bash
# Correct
--substitutions=_BACKEND_URL=https://example.com

# Wrong (missing equals sign)
--substitutions _BACKEND_URL=https://example.com
```

### Issue: Image Not Found After Build

**Symptom:** `gcloud run deploy` can't find the image

**Solution:** Check image name matches exactly
```bash
# List images
gcloud container images list --repository=gcr.io/PROJECT_ID

# Verify tags
gcloud container images list-tags gcr.io/PROJECT_ID/SERVICE_NAME
```

---

## Cost Optimization

### Reduce Build Times

1. **Use .dockerignore**
   - Exclude unnecessary files
   - Reduces upload time

2. **Multi-stage builds**
   - Already implemented in Dockerfiles
   - Smaller final images

3. **Layer caching**
   - Cloud Build caches layers automatically
   - Order Dockerfile commands by change frequency

### Reduce Build Frequency

1. **Only build on changes**
   - Use Cloud Build triggers with path filters
   - Skip builds for documentation changes

2. **Build only what changed**
   - Separate backend/frontend builds
   - Don't rebuild both if only one changed

---

## Security Best Practices

### ✅ Implemented

- ✅ Use specific base images with versions
- ✅ Multi-stage builds to reduce attack surface
- ✅ No secrets in build configuration
- ✅ Images tagged with build ID for traceability

### ✅ Recommended

- Use Artifact Analysis (formerly Container Analysis)
- Scan images for vulnerabilities
- Use Binary Authorization for deployment
- Limit IAM permissions for Cloud Build service account

---

## Additional Resources

- [Cloud Build Documentation](https://cloud.google.com/build/docs)
- [Cloud Build Configuration Reference](https://cloud.google.com/build/docs/build-config-file-schema)
- [Cloud Build Best Practices](https://cloud.google.com/build/docs/best-practices)
- [Dockerfile Best Practices](https://docs.docker.com/develop/dev-best-practices/)

---

**Last Updated:** November 15, 2025


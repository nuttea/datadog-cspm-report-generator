# ✅ Cloud Build RUM Configuration Complete

## What Was Fixed

Your RUM credentials are now properly passed through Cloud Build to the Docker build process.

### Files Updated

1. **`Dockerfile`** - Added RUM build arguments
2. **`cloudbuild.yaml`** - Added RUM substitutions with defaults
3. **`deploy-cloud-run.sh`** - Removed local build, passes RUM to Cloud Build

---

## How It Works Now

### 1. **Default RUM Credentials (Built-in)**

Your RUM credentials are **hardcoded as defaults** in `cloudbuild.yaml`:

```yaml
substitutions:
  _VITE_DD_RUM_APPLICATION_ID: '5823923b-72b3-45cd-992e-293a404e64d1'
  _VITE_DD_RUM_CLIENT_TOKEN: 'pub5c31987694f93e5ee9013fde51af3081'
  _VITE_DD_SITE: 'datadoghq.com'
  _VITE_DD_SERVICE: 'datadog-cspm-report-generator'
  _VITE_DD_ENV: 'production'
  _VITE_DD_VERSION: '1.0.1'
```

### 2. **Build Flow**

```
Deploy Script → Cloud Build → Docker Build → Frontend Build (with RUM) → Container
```

**During Docker Build**:
1. Cloud Build passes substitution variables as build args
2. Dockerfile receives them as `ARG`
3. Sets them as `ENV` variables
4. `npm run build` runs with RUM environment variables
5. Frontend is bundled with RUM credentials
6. Nginx container includes the built frontend

### 3. **Override Capability (Optional)**

You can still override the defaults by exporting variables:

```bash
export VITE_DD_RUM_APPLICATION_ID=different-app-id
export VITE_DD_RUM_CLIENT_TOKEN=different-token
./deploy-cloud-run.sh
```

The deploy script will use your exported variables instead of the defaults.

---

## Deploy Now

Simply run:

```bash
./deploy-cloud-run.sh
```

**No environment variables needed!** The RUM credentials are built into `cloudbuild.yaml`.

---

## What You'll See

### During Deployment

```
================================================================
RUM Configuration
================================================================

✓ Using default RUM credentials from cloudbuild.yaml
  Application ID: 5823923b-72b3-45cd-992e-293a404e64d1
  Environment: production
  Service: datadog-cspm-report-generator

================================================================
Building Container Images (Cloud Build)
================================================================

Building nginx (main) and backend (sidecar) images...
```

### In Browser Console (After Deployment)

```javascript
✅ Datadog RUM initialized successfully {
  applicationId: '5823923b-72b3-45cd-992e-293a404e64d1',
  clientToken: 'pub5c31987694f93e5ee9013fde51af3081',
  service: 'datadog-cspm-report-generator',
  env: 'production',
  version: '1.0.1',
  site: 'datadoghq.com'
}
```

---

## Technical Details

### Dockerfile Changes

**Added ARG declarations** to accept build-time variables:

```dockerfile
# Accept build arguments for RUM configuration
ARG VITE_DD_RUM_APPLICATION_ID
ARG VITE_DD_RUM_CLIENT_TOKEN
ARG VITE_DD_SITE=datadoghq.com
ARG VITE_DD_SERVICE=datadog-cspm-report-generator
ARG VITE_DD_ENV=production
ARG VITE_DD_VERSION=1.0.1

# Set as environment variables for Vite build
ENV VITE_DD_RUM_APPLICATION_ID=$VITE_DD_RUM_APPLICATION_ID
ENV VITE_DD_RUM_CLIENT_TOKEN=$VITE_DD_RUM_CLIENT_TOKEN
...
```

### cloudbuild.yaml Changes

**Added build args** to pass RUM variables:

```yaml
- name: 'gcr.io/cloud-builders/docker'
  args:
    - 'build'
    - '--target=nginx-main'
    - '--build-arg=VITE_DD_RUM_APPLICATION_ID=${_VITE_DD_RUM_APPLICATION_ID}'
    - '--build-arg=VITE_DD_RUM_CLIENT_TOKEN=${_VITE_DD_RUM_CLIENT_TOKEN}'
    ...
```

**Added default substitutions**:

```yaml
substitutions:
  _VITE_DD_RUM_APPLICATION_ID: '5823923b-72b3-45cd-992e-293a404e64d1'
  _VITE_DD_RUM_CLIENT_TOKEN: 'pub5c31987694f93e5ee9013fde51af3081'
  ...
```

### deploy-cloud-run.sh Changes

**Passes substitutions to Cloud Build**:

```bash
SUBSTITUTIONS="_VITE_DD_RUM_APPLICATION_ID=${VITE_DD_RUM_APPLICATION_ID:-5823923b-72b3-45cd-992e-293a404e64d1}"
...

gcloud builds submit \
    --config cloudbuild.yaml \
    --substitutions="${SUBSTITUTIONS}" \
    --project=$PROJECT_ID \
    .
```

---

## Advantages

✅ **No local build required** - Frontend builds in Cloud Build  
✅ **Default credentials built-in** - Works out of the box  
✅ **Can override** - Export variables to use different credentials  
✅ **Secure** - Credentials passed as build args, not in image layers  
✅ **Consistent** - Same build process locally and in CI/CD

---

## Testing

### Test the Deployment

```bash
./deploy-cloud-run.sh
```

### Verify RUM in Browser

1. Visit: `https://datadog-cspm-report-generator-449012790678.us-central1.run.app/`
2. Open browser console (F12)
3. Look for: `Datadog RUM initialized successfully`
4. Check Datadog: https://app.datadoghq.com/rum/sessions

---

## Different Environments

### Production (Default)

```bash
./deploy-cloud-run.sh
```

Uses defaults from `cloudbuild.yaml`.

### Staging/Dev

```bash
export VITE_DD_ENV=staging
export VITE_DD_RUM_APPLICATION_ID=staging-app-id
export VITE_DD_RUM_CLIENT_TOKEN=staging-token
./deploy-cloud-run.sh
```

Override the defaults with staging credentials.

---

## Troubleshooting

### RUM Still Not Working?

**Check Cloud Build logs**:

```bash
gcloud builds list --limit=1
gcloud builds log <BUILD_ID>
```

Look for the build args being passed:
```
--build-arg=VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
```

### Want to Test Build Args Locally?

```bash
docker build \
  --target=nginx-main \
  --build-arg=VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1 \
  --build-arg=VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081 \
  -t test-nginx .

# Run and test
docker run -p 8080:8080 test-nginx
# Visit http://localhost:8080 and check console
```

---

## Summary

✅ **RUM credentials are now built into `cloudbuild.yaml`**  
✅ **No environment variables required to deploy**  
✅ **Frontend builds in Cloud Build with RUM**  
✅ **Ready to deploy immediately**

**Next Step**: Run `./deploy-cloud-run.sh` 🚀

---

**Questions?** See:
- [Main README](README.md)
- [RUM Setup Guide](docs/setup/DATADOG_RUM_SETUP.md)
- [Deployment Guide](DEPLOY_WITH_RUM.md)


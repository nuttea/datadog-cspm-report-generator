# 🚀 Deploy with RUM - Quick Start

## Your RUM Configuration

Your Datadog RUM is configured with:
- **Application ID**: `5823923b-72b3-45cd-992e-293a404e64d1`
- **Client Token**: `pub5c31987694f93e5ee9013fde51af3081`
- **Environment**: `prod`
- **Service**: `datadog-cspm-report-generator`

## Deploy in 2 Steps

### Option 1: Export Variables (Recommended)

```bash
# Set RUM credentials
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
export VITE_DD_ENV=prod

# Deploy (automatically builds frontend with RUM + deploys everything)
./deploy-cloud-run.sh
```

### Option 2: Add to .env File

```bash
# Add these lines to your .env file
echo "VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1" >> .env
echo "VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081" >> .env
echo "VITE_DD_ENV=prod" >> .env

# Deploy
./deploy-cloud-run.sh
```

## What the Script Does

The updated `deploy-cloud-run.sh` now:

1. ✅ Loads `.env` file (if exists)
2. ✅ Checks for RUM credentials
3. ✅ **Builds frontend with RUM** (`npm run build`)
4. ✅ Builds Docker containers
5. ✅ Deploys to Cloud Run
6. ✅ Shows RUM status

## Verify RUM is Enabled

During deployment, look for this output:

```
================================================================
Building Frontend with RUM
================================================================

✓ RUM credentials found
  Application ID: 5823923b-72b3-45cd-992e-293a404e64d1
  Environment: prod
  Service: datadog-cspm-report-generator

Building frontend...
✓ Frontend built successfully
```

At the end:

```
✓ Deployment successful with RUM enabled!
  Check browser console for RUM initialization message
```

## After Deployment

### 1. Get Your Service URL

The script will display it, or run:

```bash
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='value(status.url)'
```

### 2. Test the Application

Visit your service URL and open browser console. You should see:

```
Datadog RUM initialized successfully {
  applicationId: '5823923b-72b3-45cd-992e-293a404e64d1',
  service: 'datadog-cspm-report-generator',
  env: 'prod',
  version: '1.0.1'
}
```

### 3. View RUM Data in Datadog

Wait 2-3 minutes, then visit:

- **RUM Sessions**: https://app.datadoghq.com/rum/sessions
- **Performance**: https://app.datadoghq.com/rum/performance/overview
- **Errors**: https://app.datadoghq.com/rum/error-tracking

Filter by:
- Service: `datadog-cspm-report-generator`
- Environment: `prod`

## Test Locally First (Optional)

Before deploying, test RUM locally:

```bash
# Set RUM variables
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
export VITE_DD_ENV=development

# Start dev server
npm run dev
```

Open http://localhost:5173 and check browser console for RUM initialization.

## Complete .env Example

Here's a complete `.env` file with all variables:

```bash
# Backend API Keys
DD_API_KEY=your_dd_api_key_here
DD_APP_KEY=your_dd_app_key_here
DD_SITE=datadoghq.com
GEMINI_API_KEY=your_gemini_api_key_here

# GCP Configuration
GCP_PROJECT_ID=your_gcp_project_id_here
GCP_REGION=us-central1

# Datadog RUM (Frontend)
VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
VITE_DD_SITE=datadoghq.com
VITE_DD_SERVICE=datadog-cspm-report-generator
VITE_DD_ENV=prod
VITE_DD_VERSION=1.0.1

# Application
PORT=3002
NODE_ENV=production
LOG_LEVEL=info
```

## Troubleshooting

### RUM Not Detected During Build

**Symptom**: Script shows "⚠️ RUM credentials not found"

**Fix**: Ensure variables are exported before running:
```bash
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
./deploy-cloud-run.sh
```

### RUM Not Working in Browser

**Symptom**: No initialization message in console

**Fix**: Check that variables were set BEFORE `npm run build`:
```bash
# Make sure these are set first
echo $VITE_DD_RUM_APPLICATION_ID  # Should print your app ID

# If empty, set them and deploy again
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
./deploy-cloud-run.sh
```

## Changes Made to deploy-cloud-run.sh

The script now includes:

1. **Frontend Build Step** (new!)
   - Checks for RUM credentials
   - Builds frontend with `npm run build`
   - Shows RUM configuration status

2. **RUM Status in Output** (new!)
   - Shows if RUM is enabled
   - Provides RUM dashboard links
   - Confirms successful deployment with RUM

All other functionality (secrets, containers, Cloud Run deploy) remains the same.

---

**Ready to deploy?** Run: `./deploy-cloud-run.sh`

**Need help?** See:
- [Full Deployment Guide](DEPLOY_WITH_RUM.md)
- [RUM Setup Guide](docs/setup/DATADOG_RUM_SETUP.md)


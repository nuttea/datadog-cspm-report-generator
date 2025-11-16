# Deploy to Cloud Run with Datadog RUM

This guide shows you how to deploy your application to Cloud Run with Datadog RUM enabled using the standard `deploy-cloud-run.sh` script.

## Your RUM Credentials

```bash
Application ID: 5823923b-72b3-45cd-992e-293a404e64d1
Client Token: pub5c31987694f93e5ee9013fde51af3081
Site: datadoghq.com
Service: datadog-cspm-report-generator
Environment: prod
```

## Quick Deploy (Recommended)

### Step 1: Set Environment Variables

```bash
# Export RUM credentials
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
export VITE_DD_SITE=datadoghq.com
export VITE_DD_SERVICE=datadog-cspm-report-generator
export VITE_DD_ENV=prod
export VITE_DD_VERSION=1.0.1

# Your existing backend credentials (if not already set)
export DD_API_KEY=your_dd_api_key
export DD_APP_KEY=your_dd_app_key
export GEMINI_API_KEY=your_gemini_api_key
export GCP_PROJECT_ID=your_gcp_project_id
export GCP_REGION=us-central1
```

### Step 2: Deploy

The deployment script will automatically:
- Build the frontend with RUM credentials
- Build container images
- Deploy to Cloud Run

```bash
./deploy-cloud-run.sh
```

The script will show you if RUM credentials were detected and confirm RUM is enabled.

## Alternative: Use .env File

Instead of exporting variables, you can add them to your `.env` file:

```bash
# Add to .env file
VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
VITE_DD_SITE=datadoghq.com
VITE_DD_SERVICE=datadog-cspm-report-generator
VITE_DD_ENV=prod
VITE_DD_VERSION=1.0.1
```

Then simply run:

```bash
./deploy-cloud-run.sh
```

The script will automatically load variables from `.env` file.

## One-Line Deploy

Set all variables inline:

```bash
VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1 \
VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081 \
VITE_DD_ENV=prod \
./deploy-cloud-run.sh
```

## Verify RUM is Working

### 1. Check Build Output

After running `npm run build`, you should see the RUM SDK included in the bundle.

### 2. Visit Your Application

```bash
# Get your service URL
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='value(status.url)'
```

### 3. Check Browser Console

Open the application and check the browser console for:

```
Datadog RUM initialized successfully {
  applicationId: '5823923b-72b3-45cd-992e-293a404e64d1',
  service: 'datadog-cspm-report-generator',
  env: 'prod',
  version: '1.0.1'
}
```

### 4. View RUM Data in Datadog

After 2-3 minutes of using the application:

- **Sessions**: https://app.datadoghq.com/rum/sessions
- **Performance**: https://app.datadoghq.com/rum/performance/overview
- **Errors**: https://app.datadoghq.com/rum/error-tracking

Filter by:
- Service: `datadog-cspm-report-generator`
- Environment: `prod`
- Application ID: `5823923b-72b3-45cd-992e-293a404e64d1`

## How RUM Environment Variables Work

### Build Time vs Runtime

**Important**: RUM credentials are embedded at **BUILD TIME** (not runtime).

When you run `npm run build`, Vite reads the `VITE_*` environment variables and bundles them into your JavaScript. This means:

1. ✅ Set `VITE_*` variables **before** running `npm run build`
2. ✅ Rebuild if you change RUM credentials
3. ❌ Setting env vars in Cloud Run won't affect RUM (frontend is already built)

### Why This Works

```javascript
// During build, Vite replaces this:
const appId = import.meta.env.VITE_DD_RUM_APPLICATION_ID;

// With this (actual value):
const appId = "5823923b-72b3-45cd-992e-293a404e64d1";
```

## Troubleshooting

### RUM Not Initializing

**Symptom**: Browser console shows "RUM not initialized: Missing applicationId or clientToken"

**Solution**: The deployment script didn't detect RUM credentials. Ensure they're set:

```bash
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
./deploy-cloud-run.sh
```

Look for this in the deployment output:
```
✓ RUM credentials found
  Application ID: 5823923b-72b3-45cd-992e-293a404e64d1
```

### Wrong Environment Showing in Datadog

**Symptom**: Sessions show `env:development` instead of `env:prod`

**Solution**: Set `VITE_DD_ENV=prod` before deploying:
```bash
export VITE_DD_ENV=prod
./deploy-cloud-run.sh
```

### No Data in Datadog

**Checks**:
1. Wait 2-3 minutes for data to appear
2. Verify RUM initialization in browser console
3. Check browser network tab for requests to `datadoghq.com`
4. Verify Application ID matches in Datadog UI

## Production Recommendations

### Adjust Sampling Rates

For high-traffic production, reduce session replay sampling:

```typescript
// Edit src/services/datadog-rum.ts
sessionSampleRate: 100,        // Keep at 100%
sessionReplaySampleRate: 20,   // Reduce to 20% for cost savings
```

Then rebuild and redeploy.

### Add Production URL to Tracing

Edit `src/services/datadog-rum.ts` and add your production URL:

```typescript
allowedTracingUrls: [
  { match: /^https?:\/\/.*\/api\/.*/, propagatorTypes: ['datadog'] },
  { match: 'https://your-service-xyz.run.app', propagatorTypes: ['datadog'] }
],
```

This enables end-to-end tracing from frontend to backend.

## Quick Command Reference

```bash
# Set RUM credentials (or add to .env file)
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
export VITE_DD_ENV=prod

# Deploy (builds frontend with RUM + deploys)
./deploy-cloud-run.sh

# Check service URL
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='value(status.url)'

# View logs
gcloud run services logs read datadog-cspm-report-generator \
  --region=us-central1 \
  --limit=50

# Test locally before deploying
npm run dev
# Then open browser and check console for RUM initialization
```

## What Gets Tracked

### Automatic
- All page loads and navigation
- All user clicks and interactions
- All API requests (frontend to backend)
- All JavaScript errors
- Core Web Vitals (LCP, FID, CLS)
- Resource loading times

### With Backend APM Integration
- Complete trace from user click → frontend → backend → Datadog API
- Correlated errors across frontend and backend
- End-to-end request timing

## Next Steps

1. ✅ Set RUM environment variables (export or add to `.env`)
2. ✅ Deploy: `./deploy-cloud-run.sh`
3. ✅ Verify deployment output shows "RUM credentials found"
4. ✅ Test the application
5. ✅ Check browser console for RUM initialization
6. ✅ Check Datadog RUM dashboard (wait 2-3 minutes)
7. 📊 Set up monitors and alerts
8. 📈 Create custom dashboards

---

**Need Help?** See:
- [RUM Setup Guide](docs/setup/DATADOG_RUM_SETUP.md)
- [Quick Reference](docs/reference/RUM_QUICK_REFERENCE.md)
- [Troubleshooting](docs/troubleshooting/QUICK_TROUBLESHOOT.md)


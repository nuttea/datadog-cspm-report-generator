# ✅ RUM Deployment Configuration Complete

## Summary

Your `deploy-cloud-run.sh` script has been updated to automatically build the frontend with Datadog RUM credentials and deploy everything to Cloud Run.

## What Was Changed

### 1. Updated `deploy-cloud-run.sh`

**Added**:
- Frontend build step with RUM detection
- RUM credential validation
- RUM status in deployment output

**The script now**:
1. Loads environment variables from `.env` file
2. **Checks for RUM credentials** (VITE_DD_RUM_*)
3. **Builds frontend with RUM** (`npm run build`)
4. Builds Docker containers
5. Deploys to Cloud Run
6. Shows RUM enablement status

### 2. Updated `src/services/datadog-rum.ts`

**Added**:
- `trackBfcacheViews: true` option (as per your config)

### 3. Removed Unnecessary Files

- ❌ Deleted `deploy-with-rum.sh` (no longer needed)

### 4. Created Quick-Start Guides

- ✅ `DEPLOY_NOW.md` - Quick 2-step deploy guide with your credentials
- ✅ `DEPLOY_WITH_RUM.md` - Complete deployment documentation
- ✅ Updated to use single `deploy-cloud-run.sh` script

## Your RUM Credentials

```bash
Application ID: 5823923b-72b3-45cd-992e-293a404e64d1
Client Token: pub5c31987694f93e5ee9013fde51af3081
Environment: prod
Service: datadog-cspm-report-generator
```

## How to Deploy Now

### Quick Deploy

```bash
# Option 1: Export and deploy
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
export VITE_DD_ENV=prod
./deploy-cloud-run.sh
```

```bash
# Option 2: Add to .env and deploy
cat >> .env << EOF
VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
VITE_DD_ENV=prod
EOF

./deploy-cloud-run.sh
```

## What You'll See

### During Deployment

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

================================================================
Building Container Images
================================================================
...

================================================================
Deployment Complete!
================================================================

✓ Deployment successful with RUM enabled!
  Check browser console for RUM initialization message

3. View Datadog Monitoring:
   - Backend APM: https://app.datadoghq.com/apm/traces
   - Frontend RUM: https://app.datadoghq.com/rum/sessions
   - Filter by service: datadog-cspm-report-generator
```

### In Browser Console (After Visiting Your App)

```javascript
Datadog RUM initialized successfully {
  applicationId: '5823923b-72b3-45cd-992e-293a404e64d1',
  service: 'datadog-cspm-report-generator',
  env: 'prod',
  version: '1.0.1',
  site: 'datadoghq.com'
}
```

### In Datadog (After 2-3 Minutes)

Visit https://app.datadoghq.com/rum/sessions and you'll see:
- User sessions from your application
- Performance metrics (page load times, Core Web Vitals)
- User actions and clicks
- JavaScript errors
- API request traces
- Session replay recordings

## Key Points

### ✅ Single Script Deployment

No need for multiple scripts! `deploy-cloud-run.sh` handles everything:
- ✅ Frontend build with RUM
- ✅ Backend build
- ✅ Container builds
- ✅ Cloud Run deployment
- ✅ All in one command

### ✅ RUM Credentials at Build Time

Important: RUM credentials are baked into the frontend bundle during `npm run build`. 

The deploy script:
1. Reads `VITE_*` env vars
2. Runs `npm run build` (bundles frontend with RUM)
3. Packages built frontend in Docker
4. Deploys to Cloud Run

### ✅ Automatic Detection

The script automatically detects if RUM credentials are present:
- **Found**: Builds with RUM, shows success message
- **Not found**: Builds without RUM, shows warning

## Files Updated

| File | Status | Purpose |
|------|--------|---------|
| `deploy-cloud-run.sh` | ✅ Updated | Added frontend build + RUM detection |
| `src/services/datadog-rum.ts` | ✅ Updated | Added `trackBfcacheViews` option |
| `DEPLOY_NOW.md` | ✅ Created | Quick-start guide with your credentials |
| `DEPLOY_WITH_RUM.md` | ✅ Updated | Complete deployment documentation |
| `deploy-with-rum.sh` | ❌ Removed | No longer needed |

## Testing Before Deploy

### Local Test

```bash
# Set RUM vars for local testing
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
export VITE_DD_ENV=development

# Start dev server
npm run dev

# Open http://localhost:5173
# Check browser console for RUM initialization
```

### Build Test

```bash
# Set RUM vars
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
export VITE_DD_ENV=prod

# Build locally
npm run build

# Check dist/assets/*.js for your Application ID
grep -r "5823923b-72b3-45cd-992e-293a404e64d1" dist/
```

If the grep finds your Application ID, RUM is successfully baked into the bundle!

## Next Steps

1. ✅ **Set RUM environment variables** (export or add to `.env`)
2. ✅ **Run deployment**: `./deploy-cloud-run.sh`
3. ✅ **Verify RUM in output**: Look for "RUM credentials found"
4. ✅ **Test application**: Visit your Cloud Run URL
5. ✅ **Check browser console**: Confirm RUM initialization
6. ✅ **View in Datadog**: Check RUM sessions after 2-3 minutes

## Quick Reference

| Command | Purpose |
|---------|---------|
| `./deploy-cloud-run.sh` | Deploy everything (frontend with RUM + backend + containers) |
| `npm run dev` | Test RUM locally before deploying |
| `npm run build` | Build frontend with RUM (done automatically by deploy script) |

## Documentation

- **Quick Start**: [DEPLOY_NOW.md](DEPLOY_NOW.md)
- **Full Guide**: [DEPLOY_WITH_RUM.md](DEPLOY_WITH_RUM.md)
- **RUM Setup**: [docs/setup/DATADOG_RUM_SETUP.md](docs/setup/DATADOG_RUM_SETUP.md)
- **RUM Reference**: [docs/reference/RUM_QUICK_REFERENCE.md](docs/reference/RUM_QUICK_REFERENCE.md)

---

## Ready to Deploy? 🚀

```bash
export VITE_DD_RUM_APPLICATION_ID=5823923b-72b3-45cd-992e-293a404e64d1
export VITE_DD_RUM_CLIENT_TOKEN=pub5c31987694f93e5ee9013fde51af3081
export VITE_DD_ENV=prod
./deploy-cloud-run.sh
```

**That's it!** The script handles everything else automatically.


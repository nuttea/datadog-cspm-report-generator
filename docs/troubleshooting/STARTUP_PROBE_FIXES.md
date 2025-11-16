# Startup Probe Failure - Fixes Applied

## Issue
Cloud Run deployment was failing with:
```
ERROR: The user-provided container failed the configured startup probe checks
```

## Root Causes Identified

### 1. ❌ NODE_OPTIONS Conflict with ES Modules
**Problem:**
```yaml
- name: NODE_OPTIONS
  value: "--require dd-trace/init"  # CommonJS require doesn't work with ES modules
```

**Impact:**
- `--require` uses CommonJS syntax
- Our code uses ES modules (`import` statements)
- This prevents the tracer from loading and can crash the app

**Solution:**
✅ Removed `NODE_OPTIONS` from deployment YAML
✅ Rely on explicit `import tracer from './tracer.js'` in code

### 2. ❌ Missing Winston Logger in index-unified.js
**Problem:**
- `server/index.js` was updated with Winston logger
- `server/index-unified.js` (used by Dockerfile.unified) was not updated
- Winston import was missing, causing potential errors

**Solution:**
✅ Added `import winston from 'winston'`
✅ Added Winston logger configuration with Datadog correlation

### 3. ⚠️ Aggressive Startup Probe Timing
**Problem:**
```yaml
initialDelaySeconds: 10  # Too short for dd-trace initialization
timeoutSeconds: 5        # Too short
failureThreshold: 3      # Not enough retries
```

**Impact:**
- dd-trace needs time to initialize (connects to sidecar on port 8126)
- Sidecar needs time to start
- Not enough time/retries for healthy startup

**Solution:**
✅ Increased `initialDelaySeconds` to 15 seconds
✅ Increased `timeoutSeconds` to 10 seconds
✅ Increased `failureThreshold` to 5 retries
✅ Total startup time: 15s initial + (10s × 10s × 5) = up to 65 seconds

## Changes Made

### 1. deploy-cloud-run-unified.sh

**Removed:**
```yaml
- name: NODE_OPTIONS
  value: "--require dd-trace/init"
```

**Updated Startup Probe:**
```yaml
startupProbe:
  httpGet:
    path: /health
    port: 8080
  initialDelaySeconds: 15  # Was: 10
  timeoutSeconds: 10       # Was: 5
  periodSeconds: 10
  failureThreshold: 5      # Was: 3
```

### 2. server/index-unified.js

**Added Winston Import:**
```javascript
import winston from 'winston';
```

**Added Logger Configuration:**
```javascript
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: process.env.DD_SERVICE || 'datadog-cspm-report-generator',
    env: process.env.DD_ENV || process.env.NODE_ENV || 'production',
  },
  transports: [
    new winston.transports.Console({
      format: winston.format.json(),
    }),
  ],
});
```

## How dd-trace Initialization Works Now

### In Code (Correct Way for ES Modules):
```javascript
// server/index-unified.js (lines 18-23)
import dotenv from 'dotenv';
dotenv.config();

// Initialize Datadog tracer BEFORE any other imports
import tracer from './tracer.js';
```

### tracer.js:
```javascript
import tracer from 'dd-trace';

tracer.init({
  service: process.env.DD_SERVICE,
  env: process.env.DD_ENV,
  logInjection: true,  // Enables Winston trace correlation
  runtimeMetrics: true,
  // ... other config
});

export default tracer;
```

### Container Communication:
```
App Container (localhost)
  ↓ dd-trace sends traces to
localhost:8126 (Datadog Sidecar)
  ↓ sidecar forwards to
Datadog API (intake.datadoghq.com)
```

## Startup Sequence

```
1. Cloud Run starts both containers:
   - App container (node server/index-unified.js)
   - Datadog sidecar (gcr.io/datadoghq/serverless-init)

2. Sidecar starts listening on ports:
   - 8126 (APM traces)
   - 8125 (DogStatsD metrics)
   
3. App starts (~2-5 seconds):
   - dotenv.config() loads environment
   - tracer.js initializes dd-trace
   - dd-trace connects to sidecar at localhost:8126
   - Express app starts on port 8080
   - /health endpoint becomes available

4. Startup Probe checks (after 15 seconds):
   - HTTP GET localhost:8080/health
   - Every 10 seconds, up to 5 failures allowed
   - If healthy: Container marked ready
   - If 5 failures: Container restart
```

## Testing the Fixes

### 1. Rebuild and Deploy
```bash
./deploy-cloud-run-unified.sh
```

### 2. Watch Logs During Startup
```bash
# In separate terminal, watch logs
gcloud logging tail "resource.type=cloud_run_revision \
  AND resource.labels.service_name=datadog-cspm-report-generator" \
  --project=datadog-ese-sandbox
```

### 3. Verify Startup
Look for these log entries:
```
✓ Datadog APM tracer initialized
  Service: datadog-cspm-report-generator
  Environment: production
  Version: 1.0.1

🚀 Datadog CSPM Report Generator (Unified Server)
✅ Server running on: http://localhost:8080
✅ Health check: http://localhost:8080/health
```

### 4. Check Health Endpoint
```bash
# After deployment succeeds
curl https://datadog-cspm-report-generator-[PROJECT_NUMBER].us-central1.run.app/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2025-11-15T17:30:00.000Z",
  "hasDefaultKeys": true
}
```

## Common Startup Issues

### Issue: "Cannot find module 'winston'"
**Cause:** Winston not installed in production dependencies
**Solution:** Run `npm install` (already done)

### Issue: "Port 8126 connection refused"
**Cause:** Sidecar not started or not ready
**Solution:** Increase `initialDelaySeconds` (already done)

### Issue: "Failed to connect to localhost:8126"
**Cause:** dd-trace trying to connect before sidecar ready
**Solution:** Sidecar startup probe ensures it's ready before app checks

### Issue: Still failing after fixes
**Debug steps:**
```bash
# 1. Check if both containers are starting
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format=json | jq '.spec.template.spec.containers[].name'

# Expected: ["app", "datadog-sidecar"]

# 2. Check container logs separately
gcloud logging read "resource.labels.service_name=datadog-cspm-report-generator \
  AND jsonPayload.container=app" \
  --limit=50

# 3. Check sidecar logs
gcloud logging read "resource.labels.service_name=datadog-cspm-report-generator \
  AND jsonPayload.container=datadog-sidecar" \
  --limit=50
```

## Expected Behavior After Fixes

✅ App container starts successfully
✅ Sidecar container starts successfully  
✅ dd-trace connects to sidecar at localhost:8126
✅ Startup probe succeeds after 15-25 seconds
✅ Service becomes available
✅ Traces appear in Datadog APM within 1-2 minutes

## Next Steps

1. ✅ Deploy with fixes applied
2. ✅ Verify both containers start successfully
3. ✅ Test /health endpoint
4. ✅ Generate traffic to application
5. ✅ View traces in Datadog APM
6. ✅ Check logs with trace correlation

## Files Modified

- ✅ `deploy-cloud-run-unified.sh` - Removed NODE_OPTIONS, updated probe timing
- ✅ `server/index-unified.js` - Added Winston logger
- ✅ `STARTUP_PROBE_FIXES.md` - This document

## References

- [dd-trace ES Module Support](https://github.com/DataDog/dd-trace-js#ecmascript-modules)
- [Cloud Run Startup Probes](https://cloud.google.com/run/docs/configuring/healthchecks)
- [Cloud Run Multi-container](https://cloud.google.com/run/docs/configuring/services/containers)


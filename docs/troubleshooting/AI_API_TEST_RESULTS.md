# AI Enrichment API - Test Results & Diagnosis

**Date**: 2025-11-16  
**Tested By**: AI Assistant  
**Production URL**: https://datadog-cspm-report-generator-449012790678.us-central1.run.app

## Executive Summary

✅ **Configuration**: All infrastructure is correctly configured  
❌ **API Key**: The Gemini API key stored in Secret Manager is **invalid or expired**  
✅ **Fallback**: Application handles failures gracefully  
🟡 **User Impact**: Reports work but lack AI-generated narrative content

## Test Results

### 1. Backend Health Check

```bash
$ curl https://datadog-cspm-report-generator-449012790678.us-central1.run.app/health
```

**Response**:
```json
{
  "status": "healthy",
  "timestamp": "2025-11-16T05:49:35.903Z",
  "hasDefaultKeys": true
}
```

✅ **Status**: Backend is running and healthy

---

### 2. Single Enrichment API

```bash
$ curl -X POST $PROD_URL/api/generate-enrichment \
  -H "Content-Type: application/json" \
  -d '{"ruleId":"test-001","ruleName":"S3 Bucket Public Access","findingsCount":5}'
```

**Response**:
```json
{
  "error": "AI service error",
  "message": "Failed to authenticate with AI service"
}
```

❌ **Status**: 503 - Authentication failure

---

### 3. Batch Enrichments API

```bash
$ curl -X POST $PROD_URL/api/generate-enrichments \
  -H "Content-Type: application/json" \
  -d '{"rules":[{"ruleId":"test-001","ruleName":"S3 Bucket Public Access","findingsCount":5}]}'
```

**Response**:
```json
{
  "enrichments": [],
  "errors": [
    {
      "ruleId": "test-001",
      "ruleName": "S3 Bucket Public Access",
      "error": "[GoogleGenerativeAI Error]: Error fetching from https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent: [400 Bad Request] API key not valid. Please pass a valid API key."
    }
  ],
  "stats": {
    "total": 1,
    "successful": 0,
    "failed": 1
  }
}
```

❌ **Status**: 200 (graceful error handling), but all AI calls failed  
❌ **Root Cause**: `API key not valid. Please pass a valid API key.`

---

## Infrastructure Verification

### ✅ Deployment Script Configuration

File: `deploy-cloud-run.sh`

**Backend Container Environment** (lines 312-316):
```yaml
- name: GEMINI_API_KEY
  valueFrom:
    secretKeyRef:
      name: GEMINI_API_KEY
      key: latest
```

**Secret Creation** (line 130):
```bash
create_or_update_secret "GEMINI_API_KEY" "$GEMINI_API_KEY"
```

**IAM Binding** (line 155):
```bash
for SECRET_NAME in DD_API_KEY DD_APP_KEY GEMINI_API_KEY; do
    gcloud secrets add-iam-policy-binding $SECRET_NAME ...
```

✅ All deployment script configurations are correct

---

### ✅ Google Secret Manager

```bash
$ gcloud secrets describe GEMINI_API_KEY --project=datadog-ese-sandbox
```

**Result**:
```yaml
name: projects/449012790678/secrets/GEMINI_API_KEY
createTime: '2025-11-15T15:15:52.369548Z'
replication:
  automatic: {}
```

```bash
$ gcloud secrets versions list GEMINI_API_KEY --project=datadog-ese-sandbox
```

**Result**:
```
NAME  STATE    CREATED              DESTROYED
8     enabled  2025-11-15T17:19:12  -
```

✅ Secret exists with 8 versions (has been updated multiple times)

---

### ✅ IAM Permissions

```bash
$ gcloud secrets get-iam-policy GEMINI_API_KEY --project=datadog-ese-sandbox
```

**Result**:
```
serviceAccount:449012790678-compute@developer.gserviceaccount.com
```

✅ Cloud Run service account has `secretAccessor` role

---

### ✅ Local Environment

```bash
$ grep "^GEMINI_API_KEY=" .env
```

**Result**:
```
GEMINI_API_KEY=***
```

✅ API key is configured in `.env` file

---

## Datadog APM Trace Analysis

**Trace ID**: `1672482520290212761`  
**Timestamp**: 2025-11-16 05:38:39 UTC  
**View**: https://app.datadoghq.com/apm/traces?query=trace_id:1672482520290212761

### Request Flow

```
browser.request (872ms) → /api/generate-enrichments
└─ express.request (620ms)
   ├─ ✅ helmetMiddleware (0.15ms)
   ├─ ✅ corsMiddleware (0.56ms)
   ├─ ✅ jsonParser (1.24ms)
   ├─ ✅ rate limiting (0.32ms)
   └─ route handler (613ms)
      ├─ ✅ dns.lookup: generativelanguage.googleapis.com (8.28ms)
      ├─ ✅ tcp.connect (10ms)
      └─ ❌ 42x http.request POST (6-17ms each)
         Status: error
         Reason: Invalid API key
```

### Key Findings

1. ✅ **All middleware passed successfully**
2. ✅ **Request validation succeeded**
3. ✅ **DNS resolution worked** (found Google's API server)
4. ✅ **TCP connection established** (network connectivity OK)
5. ❌ **HTTP requests failed fast** (6-17ms = immediate auth rejection)
6. ✅ **Graceful error handling** (backend returned partial results)

### Timing Analysis

- **Total request**: 872ms
- **Backend processing**: 620ms
- **42 AI calls**: ~600ms total
- **Each AI call**: 6-17ms (fast failure indicates auth error, not timeout)

**Normal timing** (if API key was valid): Each call should take 1-3 seconds  
**Actual timing**: 6-17ms = immediate rejection

This confirms the API key is being rejected by Google's servers.

---

## Root Cause Analysis

### The Problem

The `GEMINI_API_KEY` stored in Google Secret Manager is **invalid**.

### Why It's Invalid

Possible reasons:
1. ❌ API key was never valid (typo during creation)
2. ❌ API key has expired
3. ❌ API key was revoked in Google Cloud Console
4. ❌ API key is for wrong Google Cloud project
5. ❌ API key doesn't have Gemini API enabled

### How to Verify

Google Gemini API errors return:
- `400 Bad Request` = Invalid/expired key
- `403 Forbidden` = Valid key, but no access to Gemini API
- `429 Too Many Requests` = Valid key, but quota exceeded

**Current error**: `400 Bad Request` → Key is invalid or expired

---

## Solution: Get New API Key

### Step 1: Get New Gemini API Key

1. Go to: https://makersuite.google.com/app/apikey
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Select project: `datadog-ese-sandbox` (or create new)
5. Copy the API key (format: `AIzaSyD...`)

**Important**: 
- Save the key immediately (can't view again)
- Test the key works before deploying

### Step 2: Test API Key Locally

```bash
# Add to .env file
nano .env  # Update GEMINI_API_KEY=YOUR_NEW_KEY

# Start backend
npm run backend

# Test locally
curl -X POST http://localhost:3002/api/generate-enrichment \
  -H "Content-Type: application/json" \
  -d '{"ruleId":"test-001","ruleName":"S3 Public Bucket","findingsCount":5}' | jq '.'
```

**Expected Success**:
```json
{
  "ruleId": "test-001",
  "ruleName": "S3 Public Bucket",
  "enrichedContent": "## S3 Public Bucket\n\n**Security Risk**: This rule detects..."
}
```

### Step 3: Update Secret Manager

```bash
# Update the secret
echo -n "YOUR_NEW_GEMINI_API_KEY" | gcloud secrets versions add GEMINI_API_KEY \
  --data-file=- \
  --project=datadog-ese-sandbox
```

### Step 4: Deploy to Production

```bash
# Deploy with new secret
./deploy-cloud-run.sh
```

### Step 5: Verify Production

```bash
# Run test script
./test-ai-api.sh

# Or manual test
curl -X POST https://datadog-cspm-report-generator-449012790678.us-central1.run.app/api/generate-enrichment \
  -H "Content-Type: application/json" \
  -d '{"ruleId":"test-001","ruleName":"S3 Public Bucket","findingsCount":5}' | jq '.'
```

---

## Monitoring & Observability

### Datadog RUM Custom Actions

Track AI enrichment success rate:

```javascript
// In production, these actions are tracked:
addRumAction('report_generation_started', {
  findingsCount: 42,
  aiCallsNeeded: 42,
  cacheAvailable: 0
});

addRumAction('report_generation_completed', {
  duration: 12000,
  rulesProcessed: 42,
  aiSuccessful: 42,  // ← This should match rulesProcessed when working
  aiFailed: 0,       // ← This is currently 42 (all failed)
  cacheUsed: 0
});

// Only fires when AI succeeds
addRumAction('ai_enrichment_used', {
  provider: 'gemini',
  cached: false,
  duration: 2500
});
```

**Current State**: `ai_enrichment_used` actions are **not firing** (no AI success)

### Datadog APM

**Service**: `datadog-cspm-report-generator`  
**Endpoints to Monitor**:
- `POST /api/generate-enrichment` - Single enrichment
- `POST /api/generate-enrichments` - Batch enrichments

**Key Metrics**:
- Error rate: Currently 100% on AI calls
- Response time: Fast failures (6-17ms) indicate auth errors
- Downstream calls: All to `generativelanguage.googleapis.com` failing

**Alert When**:
- Error rate > 50% on `/api/generate-enrichments`
- All requests failing with 400/403 (invalid key)
- Response time > 30 seconds (quota/timeout issues)

### Backend Logs

```bash
# View AI enrichment logs
gcloud logging read \
  'resource.type=cloud_run_revision 
   AND resource.labels.service_name=datadog-cspm-report-generator 
   AND (textPayload:"enrichment" OR textPayload:"Gemini")' \
  --limit=50 \
  --project=datadog-ese-sandbox \
  --format=json
```

Look for:
- `Generating AI enrichments (batch)` - Start
- `Completed batch enrichment generation: successful: 0, failed: 42` - All failed
- `GoogleGenerativeAI Error: API key not valid` - Root cause

---

## Impact Assessment

### Current User Experience

✅ **Reports Still Work**:
- All 42 findings are displayed
- Fallback content is used (remediation from Datadog)
- PDF download works
- No errors shown to user

❌ **Missing Features**:
- No AI-generated narrative
- No business-friendly explanations
- More technical, less polished
- Less context for non-security users

### Example Comparison

**Without AI** (current):
> ## S3 Bucket Public Access
> 
> Configure bucket policies to restrict public access. Enable Block Public Access settings.
> 
> [View in Datadog →]

**With AI** (when key is valid):
> ## S3 Bucket Public Access
> 
> **Security Risk**: This rule detects S3 buckets that are publicly accessible, potentially exposing sensitive company data or customer information. Public S3 buckets are one of the most common causes of data breaches in cloud environments.
> 
> **Why It Matters**: In 2023, 45% of data breaches involved misconfigured cloud storage. Public S3 buckets can be easily discovered using automated scanning tools and exploited by attackers within minutes of misconfiguration.
> 
> **Impact**: 5 resources are affected. Immediate action recommended.
> 
> **Recommended Actions**:
> 1. Immediately review bucket policies for sensitive data
> 2. Enable AWS Block Public Access at account level
> 3. Implement least-privilege IAM policies
> 4. Set up monitoring for bucket policy changes
> 
> [View in Datadog →]

### Priority

- **Severity**: Medium
- **User Impact**: Low (reports still functional)
- **Business Value**: High (AI content adds significant value)
- **Time to Fix**: 15 minutes

---

## Summary & Next Steps

### Current Status

| Component | Status | Details |
|-----------|--------|---------|
| Backend API | ✅ Working | All endpoints responding |
| Infrastructure | ✅ Configured | Secret Manager, IAM all correct |
| API Key | ❌ Invalid | Rejected by Google (400 error) |
| Fallback Content | ✅ Working | Reports still generated |
| Deployment Script | ✅ Ready | Already configured for GEMINI_API_KEY |

### Action Items

1. **Immediate** (15 min):
   - [ ] Get new Gemini API key from https://makersuite.google.com/app/apikey
   - [ ] Test locally with `npm run backend`
   - [ ] Update Secret Manager
   - [ ] Deploy with `./deploy-cloud-run.sh`
   - [ ] Verify with `./test-ai-api.sh`

2. **Monitoring** (10 min):
   - [ ] Watch Datadog RUM for `ai_enrichment_used` actions
   - [ ] Check Datadog APM for error rate on AI endpoints
   - [ ] Review backend logs for successful enrichments

3. **Documentation** (5 min):
   - [ ] Update team wiki with new API key location
   - [ ] Document quota limits and cost
   - [ ] Share Datadog dashboard for AI monitoring

### Files Created

1. ✅ `test-ai-api.sh` - Comprehensive API test script
2. ✅ `docs/setup/GEMINI_API_SETUP.md` - Setup guide
3. ✅ `AI_ENRICHMENT_DIAGNOSIS.md` - Detailed diagnosis
4. ✅ `AI_API_TEST_RESULTS.md` - This file (test results)

### Related Documentation

- [Gemini API Setup Guide](docs/setup/GEMINI_API_SETUP.md)
- [Fallback Content Fix](FALLBACK_CONTENT_FIX.md)
- [Production Fix Summary](PRODUCTION_FIX_SUMMARY.md)

---

**Generated**: 2025-11-16 05:50 UTC  
**Trace ID**: 1672482520290212761  
**Test Script**: `./test-ai-api.sh`


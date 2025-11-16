# AI Enrichment API - Diagnosis & Fix

## Trace Analysis

**Trace ID**: `1672482520290212761`  
**Timestamp**: 2025-11-16 05:38:39 UTC  
**Duration**: 872ms  
**Status**: ❌ All AI calls failed

### What Happened

1. ✅ **Browser Request**: User clicked "Generate Report"
   - Frontend → Backend: `POST /api/generate-enrichments`
   - Payload: 42 CSPM rules needing AI enrichment

2. ✅ **Backend Processing**: Request received successfully
   - Passed through all middleware (helmet, CORS, rate limiting)
   - Validation successful
   - Total backend processing: 620ms

3. ❌ **AI API Calls**: 42 HTTP POST requests to Google Gemini API
   - Target: `generativelanguage.googleapis.com`
   - **All 42 requests failed with "error" status**
   - Each request took ~6-17ms to fail (fast failure = auth error)

4. ✅ **Fallback Response**: Backend returned graceful error
   - Status: 200 OK (graceful degradation)
   - Returned: `{ enrichments: [], errors: [42 items], stats: { successful: 0, failed: 42 } }`

### Trace Breakdown

```
browser.request (872ms)
└─ express.request (620ms)
   ├─ helmetMiddleware (0.15ms) ✅
   ├─ corsMiddleware (0.56ms) ✅
   ├─ jsonParser (1.24ms) ✅
   ├─ rate limiting (0.32ms) ✅
   └─ route handler (613ms)
      ├─ dns.lookup: generativelanguage.googleapis.com (8.28ms) ✅
      ├─ tcp.connect (10ms) ✅
      └─ 42x http.request POST (6-17ms each) ❌ ALL FAILED
```

### Error Details

**From Test API Call**:
```json
{
  "error": "[GoogleGenerativeAI Error]: Error fetching from https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent: [400 Bad Request] API key not valid. Please pass a valid API key."
}
```

**Root Cause**: `GEMINI_API_KEY` environment variable is either:
- ❌ Not set in Cloud Run
- ❌ Set to an invalid/expired value
- ❌ Not properly passed to backend container

## Current Cloud Run Configuration

```bash
$ gcloud run services describe datadog-cspm-report-generator --region=us-central1 --format="yaml" | grep -A 20 "env:"
```

**Backend Container Environment Variables**:
```yaml
- name: NODE_ENV
  value: production
- name: PORT
  value: '3002'
- name: DD_SERVICE
  value: datadog-cspm-report-generator
# ... other Datadog vars ...
```

**❌ MISSING**: `GEMINI_API_KEY` is NOT in the environment variables list!

## Impact

### Current Behavior

✅ **Application Still Works**:
- Reports are generated successfully
- Findings data is displayed
- PDF download works
- Fallback content is used (remediation markdown from Datadog)

❌ **Missing Features**:
- No AI-generated narrative content
- No contextual explanations
- No business-friendly summaries
- Reports are more technical, less polished

### User Experience

**Without AI** (current):
```markdown
## S3 Bucket Public Access

**Remediation**: Configure bucket policies to restrict public access...
[View in Datadog →]
```

**With AI** (desired):
```markdown
## S3 Bucket Public Access

**Security Risk**: This rule detects S3 buckets that are publicly accessible,
potentially exposing sensitive data. Public S3 buckets are a common cause of
data breaches and can lead to...

**Why It Matters**: In 2023, 45% of data breaches involved misconfigured cloud
storage. Public S3 buckets can be easily discovered and exploited...

**Recommended Actions**: 
1. Immediately review bucket policies
2. Enable Block Public Access settings
3. Implement least-privilege IAM policies
...

[View in Datadog →]
```

## Fix Required

### Step 1: Get Gemini API Key

1. Visit: https://makersuite.google.com/app/apikey
2. Sign in with Google account
3. Create API key
4. Copy key (format: `AIzaSyD...`)

### Step 2: Add to Secret Manager

```bash
# Create secret
gcloud secrets create GEMINI_API_KEY \
  --project=datadog-ese-sandbox \
  --data-file=- <<< 'YOUR_GEMINI_API_KEY_HERE'

# Grant access to Cloud Run service account
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --project=datadog-ese-sandbox \
  --member="serviceAccount:449012790678-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### Step 3: Update Deployment Script

Check if `deploy-cloud-run.sh` includes GEMINI_API_KEY in the backend container environment:

```bash
grep -C 10 "GEMINI_API_KEY" deploy-cloud-run.sh
```

If not found, add to the backend container's env section in the service YAML:

```yaml
- name: GEMINI_API_KEY
  valueFrom:
    secretKeyRef:
      name: GEMINI_API_KEY
      key: latest
```

### Step 4: Deploy

```bash
./deploy-cloud-run.sh
```

### Step 5: Verify

```bash
# Run comprehensive test
./test-ai-api.sh

# Or quick test
curl -X POST https://datadog-cspm-report-generator-449012790678.us-central1.run.app/api/generate-enrichment \
  -H "Content-Type: application/json" \
  -d '{"ruleId":"test-001","ruleName":"S3 Bucket Public Access","findingsCount":5}' | jq '.'
```

**Expected Success**:
```json
{
  "ruleId": "test-001",
  "ruleName": "S3 Bucket Public Access",
  "enrichedContent": "## S3 Bucket Public Access\n\n**Security Risk**: This rule detects..."
}
```

## Testing Tools

### 1. Test Script

```bash
./test-ai-api.sh
```

Output includes:
- Single enrichment API test
- Batch enrichment API test
- Health check
- Clear error diagnostics
- Fix instructions

### 2. Datadog Trace

View trace in Datadog APM:
- Go to: https://app.datadoghq.com/apm/traces
- Search: `trace_id:1672482520290212761`
- See full request flow and timing

### 3. Manual curl Tests

```bash
# Single enrichment
curl -X POST $PROD_URL/api/generate-enrichment \
  -H "Content-Type: application/json" \
  -d '{"ruleId":"test","ruleName":"Test","findingsCount":5}'

# Batch enrichment
curl -X POST $PROD_URL/api/generate-enrichments \
  -H "Content-Type: application/json" \
  -d '{"rules":[{"ruleId":"test","ruleName":"Test","findingsCount":5}]}'
```

## Cost & Quotas

### Gemini API Free Tier

- **RPM**: 15 requests/minute
- **RPD**: 1,500 requests/day  
- **TPM**: 1 million tokens/minute

### Typical Usage

- **42 rules per report** = 42 API calls
- **~12 seconds** to process (with rate limiting)
- **~35 reports/day** max with free tier

### If Quota Exceeded

Application will:
1. Return partial enrichments (successful ones)
2. Use fallback content for failed enrichments
3. Still generate complete, useful report
4. Log errors for monitoring

## Monitoring

### Datadog RUM

Custom actions to track:
- `report_generation_started` - Check `aiCallsNeeded`
- `report_generation_completed` - Check `rulesProcessed` vs `aiCallsNeeded`
- `ai_enrichment_used` - Only fires when AI succeeds

### Datadog APM

Service: `datadog-cspm-report-generator`  
Endpoints:
- `POST /api/generate-enrichment` - Single enrichment
- `POST /api/generate-enrichments` - Batch enrichments

Look for:
- Error rates on AI endpoints
- HTTP status codes (400 = bad key, 429 = quota)
- Downstream calls to `generativelanguage.googleapis.com`

### Backend Logs

```bash
gcloud logging read \
  'resource.type=cloud_run_revision 
   AND resource.labels.service_name=datadog-cspm-report-generator 
   AND textPayload:"enrichment"' \
  --limit=50 \
  --project=datadog-ese-sandbox
```

## Summary

| Item | Status |
|------|--------|
| **Backend API** | ✅ Working correctly |
| **AI Integration** | ❌ Missing API key |
| **Fallback Content** | ✅ Working correctly |
| **User Impact** | 🟡 Minimal (reports still work) |
| **Priority** | Medium |
| **Time to Fix** | 15 minutes |

**Next Steps**:
1. ✅ Diagnosis complete (via Datadog trace)
2. ⏳ Get Gemini API key
3. ⏳ Add to Secret Manager
4. ⏳ Update deployment script
5. ⏳ Deploy and test

---

**Related Docs**:
- [Gemini API Setup Guide](docs/setup/GEMINI_API_SETUP.md)
- [Test AI API Script](test-ai-api.sh)
- [Fallback Content Fix](FALLBACK_CONTENT_FIX.md)


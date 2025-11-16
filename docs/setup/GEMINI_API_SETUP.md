# Gemini API Setup for AI Enrichments

**Issue**: AI enrichment failing with error: `API key not valid. Please pass a valid API key.`

**Root Cause**: `GEMINI_API_KEY` environment variable is not configured in Cloud Run.

## Current Status

### Test Results

```bash
curl -X POST https://datadog-cspm-report-generator-449012790678.us-central1.run.app/api/generate-enrichments \
  -H "Content-Type: application/json" \
  -d '{"rules": [{"ruleId": "test-001", "ruleName": "Test Rule", "findingsCount": 5}]}'
```

**Response**:
```json
{
  "enrichments": [],
  "errors": [
    {
      "ruleId": "test-001",
      "ruleName": "Test Rule",
      "error": "[GoogleGenerativeAI Error]: API key not valid. Please pass a valid API key."
    }
  ],
  "stats": {
    "total": 1,
    "successful": 0,
    "failed": 1
  }
}
```

**Problem**: The GEMINI_API_KEY is either:
1. ❌ Not set in Cloud Run environment
2. ❌ Invalid or expired
3. ❌ Not properly configured

## Solution

### Step 1: Get a Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click **"Create API Key"** or **"Get API Key"**
4. Choose your Google Cloud project (or create a new one)
5. Copy the API key (it looks like: `AIzaSyD...`)

**Important**: Save this key securely - you won't be able to see it again!

### Step 2: Add to Google Secret Manager

```bash
# Create the secret
gcloud secrets create GEMINI_API_KEY \
  --data-file=- \
  --project=datadog-ese-sandbox \
  <<< 'YOUR_GEMINI_API_KEY_HERE'

# Grant Cloud Run access to the secret
gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:449012790678-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor" \
  --project=datadog-ese-sandbox
```

### Step 3: Update Cloud Run Configuration

The `deploy-cloud-run.sh` script needs to include the GEMINI_API_KEY. Check if it's already configured:

```bash
grep -A 5 "GEMINI_API_KEY" deploy-cloud-run.sh
```

If not found, you'll need to add it to the service YAML template. Look for the backend container's environment variables section and add:

```yaml
- name: GEMINI_API_KEY
  valueFrom:
    secretKeyRef:
      name: GEMINI_API_KEY
      key: latest
```

### Step 4: Redeploy

```bash
./deploy-cloud-run.sh
```

### Step 5: Verify

```bash
# Test the API
./test-ai-api.sh

# Or manually:
curl -X POST https://datadog-cspm-report-generator-449012790678.us-central1.run.app/api/generate-enrichment \
  -H "Content-Type: application/json" \
  -d '{
    "ruleId": "test-001",
    "ruleName": "S3 Bucket Public Access",
    "findingsCount": 5
  }' | jq '.'
```

**Expected Success Response**:
```json
{
  "ruleId": "test-001",
  "ruleName": "S3 Bucket Public Access",
  "enrichedContent": "## S3 Bucket Public Access\n\n**Security Risk**: This rule detects S3 buckets that are publicly accessible...\n\n[View in Datadog →](https://app.datadoghq.com/security/compliance?query=@workflow.rule.id:test-001)"
}
```

## Current Workaround

The application has a **fallback mechanism** that generates reports even when AI enrichment fails. Reports will include:

- ✅ Rule names and descriptions
- ✅ Affected resources
- ✅ Compliance frameworks
- ✅ Remediation links to Datadog
- ✅ Next steps

**Reports will still be useful** - they just won't have AI-generated narrative content.

## Testing Locally

### 1. Set the API Key

```bash
# Add to .env file
echo "GEMINI_API_KEY=YOUR_API_KEY_HERE" >> .env
```

### 2. Start Backend

```bash
npm run backend
```

### 3. Test

```bash
curl -X POST http://localhost:3002/api/generate-enrichment \
  -H "Content-Type: application/json" \
  -d '{
    "ruleId": "test-001",
    "ruleName": "S3 Bucket Public Access",
    "findingsCount": 5
  }' | jq '.'
```

## API Quotas and Limits

### Gemini API Free Tier

- **Requests per minute (RPM)**: 15
- **Requests per day (RPD)**: 1,500
- **Tokens per minute (TPM)**: 1 million

### Our Usage

- **Typical Report**: 42 rules = 42 API calls
- **Request Rate**: ~3-4 seconds per batch (with 100ms delays)
- **Total Time**: ~12 seconds for 42 enrichments

**Daily Capacity**: ~35 reports per day (at 42 rules each)

### If Quota Exceeded

The application will:
1. ✅ Log errors in the backend console
2. ✅ Return partial enrichments (successful ones)
3. ✅ Use fallback content for failed enrichments
4. ✅ Still generate a complete, useful report

## Monitoring

### Check AI Success Rate

In Datadog RUM, look for these actions:
- `report_generation_completed` - Check `aiCallsNeeded` vs `rulesProcessed`
- `ai_enrichment_used` - Only fires when AI succeeds

### Check Backend Logs

```bash
gcloud logging read \
  'resource.type=cloud_run_revision AND resource.labels.service_name=datadog-cspm-report-generator AND textPayload:"enrichment"' \
  --limit=50 \
  --project=datadog-ese-sandbox
```

Look for:
- `Generating AI enrichments (batch)` - Start of batch
- `Completed batch enrichment generation` - End with stats
- `successful: N, failed: M` - Success/failure counts

## Troubleshooting

### Error: "API key not valid"

**Cause**: API key is missing, invalid, or expired  
**Fix**: Follow steps 1-4 above to set up a new API key

### Error: "Quota exceeded"

**Cause**: Exceeded Gemini API free tier limits (15 RPM or 1,500 RPD)  
**Fix**: 
- Wait for quota to reset (resets daily)
- Upgrade to paid tier in Google Cloud Console
- Use caching to reduce API calls

### Error: "Model not found"

**Cause**: Using wrong model name (we use `gemini-pro`)  
**Fix**: Check `server/index.js` lines 554 and 641 - should be `model: 'gemini-pro'`

### Reports are empty

**Cause**: This shouldn't happen anymore with the fallback fix  
**Fix**: Check `src/App.tsx` lines 205-209 for fallback logic

## Cost Optimization

### Current Strategy

1. **Caching**: Successfully generated enrichments are cached for 30 days
2. **Batch API**: Multiple rules processed in one request batch
3. **Graceful Degradation**: Fallback content when AI fails
4. **Rate Limiting**: 100ms delay between enrichments to avoid quota issues

### Future Improvements

1. **Pre-generate Common Rules**: Cache enrichments for frequently seen rules
2. **Background Processing**: Generate enrichments asynchronously
3. **Tiered Approach**: Use AI only for complex/critical rules
4. **Alternative AI**: Consider other AI services (OpenAI, Claude) as backup

## Resources

- [Google AI Studio](https://makersuite.google.com/app/apikey) - Get API keys
- [Gemini API Documentation](https://ai.google.dev/docs) - Official docs
- [Gemini API Pricing](https://ai.google.dev/pricing) - Quotas and pricing
- [Google Secret Manager](https://console.cloud.google.com/security/secret-manager) - Manage secrets

## Summary

**Current State**: ❌ AI enrichment not working (API key not configured)  
**Impact**: ✅ Minimal - Reports still generated with fallback content  
**Priority**: Medium - Reports are functional without AI, but AI adds value  
**ETA to Fix**: 15 minutes (follow steps 1-5 above)

---

**Next Steps**:
1. Get Gemini API key
2. Add to Secret Manager
3. Update deployment
4. Test with `./test-ai-api.sh`
5. Monitor with Datadog RUM



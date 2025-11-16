# Troubleshooting Guide

This directory contains detailed troubleshooting guides and fixes for production issues.

## Recent Fixes

### AI Enrichment Issues (2025-11-16)

- **[AI_API_FIX_COMPLETE.md](AI_API_FIX_COMPLETE.md)** - Complete fix for AI enrichment API issues
  - Fixed GoogleGenerativeAI constructor usage
  - Updated to gemini-2.0-flash model
  - ✅ Tested and working

- **[GOOGLE_AI_SDK_USAGE_FIX.md](GOOGLE_AI_SDK_USAGE_FIX.md)** - Detailed SDK analysis
  - Constructor signature investigation
  - Model availability research
  - Official SDK documentation

- **[AI_API_TEST_RESULTS.md](AI_API_TEST_RESULTS.md)** - Comprehensive test results
  - Infrastructure verification
  - Datadog trace analysis
  - Local and production testing

- **[AI_ENRICHMENT_DIAGNOSIS.md](AI_ENRICHMENT_DIAGNOSIS.md)** - Initial diagnosis
  - Trace ID: 1672482520290212761
  - Root cause analysis
  - Configuration verification

### Report Generation Issues

- **[FALLBACK_CONTENT_FIX.md](FALLBACK_CONTENT_FIX.md)** - Fix for empty report sections
  - Implemented fallback content mechanism
  - Uses remediation markdown when AI fails
  - Ensures reports always have content

- **[PRODUCTION_BLACK_SCREEN_FIX.md](PRODUCTION_BLACK_SCREEN_FIX.md)** - Fixed React crash during PDF generation
  - Moved AI calls to backend
  - Implemented secure API proxy
  - Fixed browser security issues

- **[PRODUCTION_BLACK_SCREEN_ISSUE.md](PRODUCTION_BLACK_SCREEN_ISSUE.md)** - Initial investigation
  - Console error analysis
  - Playwright test results
  - Root cause identification

### Summary Documents

- **[FIX_COMPLETE_SUMMARY.md](FIX_COMPLETE_SUMMARY.md)** - Overall fix summary
- **[PRODUCTION_FIX_SUMMARY.md](PRODUCTION_FIX_SUMMARY.md)** - Production deployment results

## Common Issues

### 1. AI Enrichment Not Working

**Symptoms**: Reports missing AI-generated content, all enrichments failing

**Check**:
```bash
# Test AI endpoint
scripts/test-ai-api.sh

# Check backend logs
gcloud logging read \
  'resource.type=cloud_run_revision AND textPayload:"enrichment"' \
  --limit=50
```

**Solutions**:
1. Verify GEMINI_API_KEY is set and valid
2. Check constructor usage: `new GoogleGenerativeAI(GEMINI_API_KEY)` not `{ apiKey: ... }`
3. Verify model name is current (gemini-2.0-flash or gemini-2.5-flash)

### 2. Empty Report Sections

**Symptoms**: Report generates but sections are blank

**Check**: Backend logs for AI errors

**Solution**: Fallback content mechanism should handle this automatically

### 3. Black Screen / React Crash

**Symptoms**: Application crashes during report generation

**Check**: Browser console for errors

**Solution**: Ensure AI calls go through backend proxy, not directly from browser

### 4. 500 Errors from API

**Symptoms**: HTTP 500 errors when generating reports

**Check**: 
- Backend logs for stack traces
- Datadog APM for error details
- Gemini API SDK version and usage

**Solution**: See PRODUCTION_FIX_SUMMARY.md for SDK fixes

## Quick Diagnostics

### Test AI API
```bash
scripts/test-ai-api.sh
```

### Check Datadog Traces
```bash
# Find recent traces with errors
gcloud run services describe datadog-cspm-report-generator --region=us-central1

# View in Datadog
https://app.datadoghq.com/apm/traces?query=service:datadog-cspm-report-generator status:error
```

### Verify Environment
```bash
scripts/verify-credentials.sh
```

### Test Locally
```bash
scripts/test-local.sh
```

## Related Documentation

- [Setup Guides](../setup/) - Initial setup and configuration
- [Deployment Guides](../deployment/) - Deployment procedures
- [Testing Guides](../testing/) - Testing procedures
- [Gemini API Setup](../setup/GEMINI_API_SETUP.md) - AI API configuration

## Support

For additional help:
1. Check [Datadog RUM](https://app.datadoghq.com/rum/explorer) for user-side errors
2. Check [Datadog APM](https://app.datadoghq.com/apm/services) for backend errors
3. Review backend logs in Cloud Run console
4. Use `scripts/troubleshoot-sidecar.sh` for deployment issues

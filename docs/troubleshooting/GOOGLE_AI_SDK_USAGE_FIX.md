# GoogleGenerativeAI Constructor Fix

## Problem Found

**Root Cause**: Incorrect usage of `GoogleGenerativeAI` constructor

### Current Code (WRONG ❌)

```javascript
import { GoogleGenerativeAI } from '@google/generative-ai';

// This is WRONG - passing an object instead of a string
const genAI = new GoogleGenerativeAI({ apiKey: GEMINI_API_KEY });
```

### Official SDK Definition

From `node_modules/@google/generative-ai/dist/generative-ai.d.ts`:

```typescript
/**
 * Top-level class for this SDK
 * @public
 */
export declare class GoogleGenerativeAI {
    apiKey: string;
    constructor(apiKey: string);  // ← Takes a STRING, not an object!
    getGenerativeModel(modelParams: ModelParams, requestOptions?: RequestOptions): GenerativeModel;
}
```

From `node_modules/@google/generative-ai/dist/index.js`:

```javascript
class GoogleGenerativeAI {
    constructor(apiKey) {
        this.apiKey = apiKey;  // ← Expects apiKey to be a string
    }
    // ...
}
```

### Correct Code (✅)

```javascript
import { GoogleGenerativeAI } from '@google/generative-ai';

// This is CORRECT - passing the API key string directly
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
```

## Why This Caused "Invalid API Key" Errors

1. **What we did**: Passed an object `{ apiKey: "AIzaSyD..." }`
2. **What SDK expected**: A string `"AIzaSyD..."`
3. **What happened**: SDK used the object as the API key
4. **API request**: Google's API received `[object Object]` instead of the actual key
5. **Result**: `400 Bad Request - API key not valid`

## Files to Fix

### 1. `/server/index.js` - Line 553

**Current (WRONG)**:
```javascript
// Initialize Gemini AI
const genAI = new GoogleGenerativeAI({ apiKey: GEMINI_API_KEY });
const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
```

**Fixed (CORRECT)**:
```javascript
// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
```

### 2. `/server/index.js` - Line 640

**Current (WRONG)**:
```javascript
// Initialize Gemini AI
const genAI = new GoogleGenerativeAI({ apiKey: GEMINI_API_KEY });
const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
```

**Fixed (CORRECT)**:
```javascript
// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
```

## Testing the Fix

### 1. Local Test

```bash
# Start backend
npm run backend

# Test single enrichment
curl -X POST http://localhost:3002/api/generate-enrichment \
  -H "Content-Type: application/json" \
  -d '{
    "ruleId": "test-001",
    "ruleName": "S3 Bucket Public Access",
    "findingsCount": 5
  }' | jq '.'
```

**Expected Success**:
```json
{
  "ruleId": "test-001",
  "ruleName": "S3 Bucket Public Access",
  "enrichedContent": "## S3 Bucket Public Access\n\n**Security Risk**: ..."
}
```

### 2. Production Test

```bash
# Deploy
./deploy-cloud-run.sh

# Test production
./test-ai-api.sh
```

## SDK Information

### Package Details

- **Package**: `@google/generative-ai`
- **Version**: Check `package.json`
- **Status**: **DEPRECATED** (End of Life: August 31, 2025)
- **Replacement**: `@google/genai` (new unified SDK)

### Important Notes

1. ⚠️ **Deprecated Package**: The `@google/generative-ai` package is deprecated
2. 🔄 **Migration Recommended**: Should migrate to `@google/genai` in the future
3. 📅 **EOL Date**: Support ends August 31, 2025
4. 📚 **Migration Guide**: https://ai.google.dev/gemini-api/docs/migrate

### Constructor Signature

```typescript
// Correct usage
const genAI = new GoogleGenerativeAI(apiKey: string);

// Get model
const model = genAI.getGenerativeModel({ 
  model: string,
  // optional parameters...
});
```

## Summary

| Issue | Status |
|-------|--------|
| **Root Cause** | Incorrect constructor usage (object instead of string) |
| **Impact** | All AI enrichment calls failing with "Invalid API key" |
| **Fix** | Change `new GoogleGenerativeAI({ apiKey: KEY })` to `new GoogleGenerativeAI(KEY)` |
| **Locations** | 2 places in `server/index.js` (lines 553, 640) |
| **Test** | Local test, then deploy and test production |
| **Priority** | **HIGH** - Blocks all AI enrichment functionality |

## Datadog Trace Evidence

**Trace ID**: `1672482520290212761`

- ✅ Backend received request correctly
- ✅ SDK made HTTP requests to Google API
- ❌ All 42 requests failed with `400 Bad Request`
- ❌ Error: "API key not valid. Please pass a valid API key."
- ⏱️ Fast failures (6-17ms) = immediate rejection, not timeout
- 🔍 Conclusion: Invalid API key format (object instead of string)

## Related Documentation

- [API Test Results](AI_API_TEST_RESULTS.md)
- [AI Enrichment Diagnosis](AI_ENRICHMENT_DIAGNOSIS.md)
- [Gemini API Setup Guide](docs/setup/GEMINI_API_SETUP.md)
- [Test Script](test-ai-api.sh)

---

**Created**: 2025-11-16  
**Trace ID**: 1672482520290212761  
**Status**: Ready to fix


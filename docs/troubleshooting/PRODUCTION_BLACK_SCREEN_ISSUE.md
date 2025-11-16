# 🔴 CRITICAL: Production Black Screen Issue - Root Cause Found

## Issue Summary

**Status**: ❌ **CONFIRMED BUG IN PRODUCTION**  
**Severity**: 🔴 **CRITICAL** - Application crashes after clicking "Generate Report"  
**Impact**: Users see a blank/white screen, cannot generate reports  
**URL**: https://datadog-cspm-report-generator-449012790678.us-central1.run.app/

---

## Reproduction Steps

1. ✅ Navigate to production URL
2. ✅ Click "Fetch Findings for Preview" → Works (269 findings loaded)
3. ❌ Click "Generate Report" → **APPLICATION CRASHES** → Blank screen

---

## Root Cause

### The Problem

The frontend is trying to **call the Google Gemini API directly from the browser**, which fails in production.

### Error Details

```javascript
Error: An API Key must be set when running in a browser
  at GoogleGenAI constructor
  at App.tsx:71 - generateEnrichedReport()

Caused by:
- Minified React error #31 (Uncaught error in component)
- React crashes and unmounts the entire app
- Result: Blank/white screen
```

### Console Errors (Production)

```
🔴 Error: c1 [2025-11-16T04:37:41.067Z]
❌ Message: An API Key must be set when running in a browser
❌ User Message: AI service error. The report generation service is 
   temporarily unavailable.
❌ Recoverable: true
❌ Status Code: 503
❌ Context: {operation: generateEnrichedReport, findingsCount: 42}
❌ Stack: c1: An API Key must be set when running in a browser
    at ze (GoogleGenAI SDK)
    at App.tsx:71
    ...

Error: Minified React error #31
  Visit https://react.dev/errors/31?args[]=%5Bobject%20Error%5D
```

---

## Code Analysis

### Problematic Code in `src/App.tsx` (Line 64-93)

```typescript
const generateEnrichedReport = async (enrichedFindings: EnrichedFindingData[]) => {
  setIsEnriching(true);
  setError(null);
  
  try {
    // ❌ THIS IS THE PROBLEM - Calling Gemini API from browser
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Group findings...
    const findingsByRuleId = new Map<string, EnrichedFindingData[]>();
    // ...
    
    // ❌ Direct API call to Gemini from frontend
    const newlyEnrichedContent = new Map<string, string>();
    // ...
  } catch (error) {
    // Error handling...
  }
};
```

### Problematic Code in `src/services/ai.ts`

```typescript
// ❌ Trying to use Gemini API key in browser
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

export async function generateRuleEnrichment(...) {
  if (!GEMINI_API_KEY) {
    throw new AIError('Gemini API key not configured');
  }
  
  // ❌ Direct Gemini API call from browser
  const genAI = new GoogleGenAI(GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
  // ...
}
```

---

## Why It Works Locally But Fails in Production

### Local Development ✅
- `VITE_GEMINI_API_KEY` is set in `.env` file
- Gemini SDK can access the API key
- API calls work (but this is NOT secure!)

### Production ❌
- `VITE_GEMINI_API_KEY` is **NOT** (and **SHOULD NOT**) be exposed to browser
- Gemini API key should only exist on the backend
- Browser-based Gemini SDK throws error
- React crashes → blank screen

---

## Security Issue

**🔒 IMPORTANT**: Even if we fixed this by exposing the API key to the browser, it would be a **major security vulnerability**:

1. ❌ API keys visible in browser DevTools
2. ❌ Anyone can steal the key and make unlimited API calls
3. ❌ No rate limiting or abuse prevention
4. ❌ Violates security best practices

---

## The Correct Architecture

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│   Browser   │  HTTP   │   Backend   │   API   │   Gemini    │
│  (Frontend) │ ────────│  (Node.js)  │ ────────│     AI      │
└─────────────┘         └─────────────┘         └─────────────┘
                              ↑
                        API Key stored
                        securely here
```

**Current (Broken)**:
```
Browser ──X──> Gemini API (No API key, crashes)
```

**Should Be**:
```
Browser ──→ Backend ──→ Gemini API (API key secure)
```

---

## The Fix Required

### 1. Update Frontend to Call Backend API

Instead of calling Gemini directly, the frontend should call the backend API endpoint.

**File**: `src/App.tsx`

**Change**:
```typescript
// ❌ REMOVE THIS
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// ✅ REPLACE WITH
const response = await fetch(`${BACKEND_URL}/api/generate-enrichment`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    rules: uncachedRuleIds.map(id => ({
      ruleId: id,
      ruleName: findingsByRuleId.get(id)?.[0]?.finding.attributes.rule.name,
      findingsCount: findingsByRuleId.get(id)?.length || 0
    }))
  })
});
```

### 2. Update AI Service

**File**: `src/services/ai.ts`

**Option A**: Remove this file entirely (if all AI calls go through backend)

**Option B**: Convert to backend API wrapper:
```typescript
export async function generateRuleEnrichment(
  ruleId: string,
  ruleName: string,
  findingsCount: number
): Promise<string> {
  const response = await fetch(`/api/generate-enrichment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ruleId, ruleName, findingsCount })
  });
  
  if (!response.ok) {
    throw new AIError('Failed to generate enrichment');
  }
  
  const data = await response.json();
  return data.enrichedContent;
}
```

### 3. Backend Already Exists!

The backend endpoint is already implemented:

**File**: `server/index.js`

```javascript
// ✅ Backend endpoint already exists
app.post('/api/generate-enrichment', async (req, res) => {
  // Uses GEMINI_API_KEY from server environment
  // Secure, rate-limited, properly handled
});
```

---

## Testing Evidence

### Local Environment
- **Status**: ✅ Works (but insecure)
- **Why**: API key exposed via `VITE_GEMINI_API_KEY`
- **Screenshot**: `pdf-generation-success.png`

### Production Environment
- **Status**: ❌ **BROKEN**
- **Why**: No API key in browser, React crashes
- **Screenshot**: `prod-black-screen-error.png` (blank white screen)

---

## Impact Assessment

### User Impact
- **Severity**: 🔴 **CRITICAL**
- **Affected Users**: 100% of production users
- **Workaround**: None
- **Data Loss**: No
- **Security Risk**: High (if "fixed" incorrectly by exposing API key)

### Business Impact
- ❌ Core functionality (report generation) completely broken
- ❌ Application appears broken/unprofessional
- ❌ Users cannot complete their primary task

---

## Immediate Actions Required

### Priority 1: Fix the Bug (URGENT)

1. ✅ **Identified**: Root cause confirmed
2. 🔄 **Fix Code**: Update frontend to call backend API
3. 🔄 **Test Locally**: Verify fix works
4. 🔄 **Deploy**: Push to production
5. 🔄 **Verify**: Test on production URL

### Priority 2: Prevent Recurrence

1. Add integration tests for report generation
2. Add E2E tests that run against production-like environment
3. Add error boundaries to prevent full app crashes
4. Add monitoring/alerts for frontend errors

---

## Files That Need Changes

| File | Action | Priority |
|------|--------|----------|
| `src/App.tsx` | Update `generateEnrichedReport()` | 🔴 CRITICAL |
| `src/services/ai.ts` | Convert to API wrapper or remove | 🔴 CRITICAL |
| `.env.example` | Remove `VITE_GEMINI_API_KEY` | 🟡 HIGH |
| `docs/` | Update documentation | 🟢 MEDIUM |

---

## Next Steps

1. **Fix the code** (see "The Fix Required" section above)
2. **Test locally**:
   ```bash
   npm run build
   npm run backend &
   npx serve -s dist -p 5173
   ```
3. **Deploy to Cloud Run**:
   ```bash
   ./deploy-cloud-run.sh
   ```
4. **Verify fix** on production URL
5. **Monitor** for errors in Datadog RUM

---

## Related Files

- ✅ `PDF_GENERATION_TEST_RESULTS.md` - Local testing (works)
- ❌ `prod-black-screen-error.png` - Production screenshot (broken)
- ✅ `server/index.js` - Backend API (already implemented correctly)
- ❌ `src/App.tsx` - Frontend bug location
- ❌ `src/services/ai.ts` - Frontend bug location

---

## Datadog RUM Data

The error should be visible in Datadog RUM:
- **Application ID**: `5823923b-72b3-45cd-992e-293a404e64d1`
- **Error Type**: React crash / Gemini API error
- **View**: Production URL
- **Filter**: `@error.message:"An API Key must be set"`

---

## Conclusion

✅ **Root Cause**: Frontend calling Gemini API directly (insecure & broken)  
✅ **Fix**: Use backend API endpoint (secure & works)  
❌ **Status**: Production is broken, needs immediate fix  
🔴 **Priority**: **CRITICAL** - Core functionality down

**Estimated Fix Time**: 1-2 hours  
**Deployment Time**: ~10 minutes  
**Total Resolution Time**: ~2 hours

---

**Report Created**: November 16, 2025  
**Tested By**: Playwright Automation  
**Status**: 🔴 **AWAITING FIX**


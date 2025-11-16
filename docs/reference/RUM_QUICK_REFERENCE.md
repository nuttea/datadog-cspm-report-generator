# Datadog RUM Quick Reference

Quick guide for using Datadog Real User Monitoring (RUM) features in the application.

## Getting Started

RUM is automatically initialized when the application loads. No additional setup needed in components.

## Environment Variables

```bash
# Required
VITE_DD_RUM_APPLICATION_ID=<your-app-id>
VITE_DD_RUM_CLIENT_TOKEN=<your-client-token>

# Optional (with defaults)
VITE_DD_SITE=datadoghq.com
VITE_DD_SERVICE=datadog-cspm-report-generator
VITE_DD_ENV=development
VITE_DD_VERSION=1.0.0
```

## Common Usage

### Import RUM Functions

```typescript
import { 
  setRumUser, 
  addRumContext, 
  addRumAction, 
  addRumError,
  datadogRum 
} from '@services/datadog-rum';
```

### Track User After Login

```typescript
// After successful authentication
setRumUser({
  id: 'user-123',
  name: 'John Doe',
  email: 'john@example.com'
});
```

### Add Custom Context

```typescript
// Add global context available on all events
addRumContext('subscription', 'enterprise');
addRumContext('region', 'us-east-1');

// Remove context when no longer needed
removeRumContext('region');
```

### Track Custom Actions

```typescript
// Track specific user actions
addRumAction('report_generated', {
  findingsCount: 150,
  region: 'us1',
  duration: 3500,
  success: true
});

addRumAction('pdf_downloaded', {
  reportSize: 2.5, // MB
  pageCount: 42
});
```

### Track Custom Errors

```typescript
try {
  // Your code
  await generateReport();
} catch (error) {
  // Automatically logged via logError() function
  // Or manually:
  addRumError(error as Error, {
    operation: 'generate_report',
    findingsCount: 150,
    retryAttempt: 1
  });
}
```

### Direct RUM API Access

```typescript
import { datadogRum } from '@services/datadog-rum';

// Check if RUM is initialized
if (datadogRum.getInternalContext()) {
  // RUM is active
  
  // Add timing
  datadogRum.addTiming('custom_operation_complete');
  
  // Get current session info
  const session = datadogRum.getInternalContext();
  console.log('Session ID:', session?.session_id);
}
```

## Automatic Tracking

### Errors
All errors logged via `logError()` from `@types/errors` are automatically sent to RUM with context:

```typescript
import { logError, BackendError } from '@types/errors';

try {
  // Your code
} catch (error) {
  // Automatically sends to RUM + console
  logError(new BackendError(error.message), {
    operation: 'fetch_findings',
    region: 'us1'
  });
}
```

### User Interactions
Automatically tracked:
- ✅ Clicks on buttons, links
- ✅ Form submissions
- ✅ Page navigation
- ✅ Input changes

### Resources
Automatically tracked:
- ✅ XHR/Fetch requests
- ✅ Images, scripts, styles
- ✅ API calls to backend

### Performance
Automatically tracked:
- ✅ Page load time
- ✅ First Contentful Paint (FCP)
- ✅ Largest Contentful Paint (LCP)
- ✅ First Input Delay (FID)
- ✅ Cumulative Layout Shift (CLS)

## Configuration

Modify RUM behavior in `src/index.tsx`:

```typescript
import { initDatadogRum } from '@services/datadog-rum';

initDatadogRum({
  // Sampling rates (0-100)
  sessionSampleRate: 100,        // % of sessions to track
  sessionReplaySampleRate: 20,   // % of sessions to record
  
  // Feature flags
  trackUserInteractions: true,
  trackResources: true,
  trackLongTasks: true,
  
  // Privacy
  defaultPrivacyLevel: 'mask-user-input'  // 'allow' | 'mask' | 'mask-user-input'
});
```

## View RUM Data

Access RUM dashboards in Datadog:

- **Sessions**: https://app.datadoghq.com/rum/sessions
- **Performance**: https://app.datadoghq.com/rum/performance/overview
- **Errors**: https://app.datadoghq.com/rum/error-tracking
- **Session Replay**: Filter sessions and click "Session Replay"

## Best Practices

### DO ✅

- Track critical user actions (report generation, PDF download)
- Add context for important operations
- Use meaningful action names
- Include relevant metadata with actions
- Test RUM in development before deploying

### DON'T ❌

- Track every single click (use sampling instead)
- Add sensitive data to context (passwords, tokens, PII)
- Include large objects in context (keep it small)
- Forget to test RUM initialization
- Set session replay to 100% in high-traffic production

## Troubleshooting

### RUM Not Initializing

Check browser console for:
```
Datadog RUM not initialized: Missing applicationId or clientToken
```

**Fix**: Add `VITE_DD_RUM_APPLICATION_ID` and `VITE_DD_RUM_CLIENT_TOKEN` to `.env`

### No Data in Datadog

1. Check initialization message in console
2. Verify environment variables are correct
3. Check sampling rates (should be 100 for testing)
4. Look for browser network requests to `datadoghq.com`

### Session Replay Not Working

1. Verify `sessionReplaySampleRate` > 0
2. Check privacy level allows recording
3. Ensure `startSessionReplayRecording()` is called

## Examples

### Track Report Generation Flow

```typescript
// Before starting
addRumAction('report_generation_started', {
  region: 'us1',
  findingsCount: 150
});

try {
  // Generate report
  const report = await generateReport();
  
  // Track success
  addRumAction('report_generation_completed', {
    region: 'us1',
    findingsCount: 150,
    duration: Date.now() - startTime,
    rulesProcessed: report.rulesCount
  });
} catch (error) {
  // Automatically tracked via logError
  logError(error, {
    operation: 'report_generation',
    region: 'us1'
  });
}
```

### Track User Session Context

```typescript
// On application load or after auth
setRumUser({
  id: user.id,
  name: user.name,
  email: user.email
});

// Add tenant/organization context
addRumContext('organization_id', user.orgId);
addRumContext('plan', user.subscriptionPlan);
addRumContext('region_preference', user.defaultRegion);
```

### Monitor Feature Usage

```typescript
// Track feature adoption
addRumAction('feature_used', {
  feature: 'pdf_export',
  isFirstTime: isFirstPdfDownload
});

addRumAction('feature_used', {
  feature: 'ai_enrichment',
  model: 'gemini-2.5-flash'
});
```

## Links

- [Full Setup Guide](../setup/DATADOG_RUM_SETUP.md)
- [Datadog RUM Documentation](https://docs.datadoghq.com/real_user_monitoring/)
- [Browser SDK API](https://docs.datadoghq.com/real_user_monitoring/browser/sdk_api/)
- [Session Replay](https://docs.datadoghq.com/real_user_monitoring/session_replay/)

---

**Last Updated**: November 2025


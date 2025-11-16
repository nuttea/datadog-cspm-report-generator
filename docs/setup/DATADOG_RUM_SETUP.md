# Datadog Real User Monitoring (RUM) Setup Guide

This guide will help you set up Datadog Real User Monitoring (RUM) for the CSPM Report Generator application.

## What is Datadog RUM?

Datadog RUM provides real-time visibility into your frontend application's performance and user experience. It captures:

- **User Sessions**: Complete user journeys through your application
- **Page Views**: Performance metrics for each page load
- **User Actions**: Clicks, navigation, and interactions
- **Errors**: JavaScript errors and failed requests
- **Resources**: Performance of API calls, images, and other assets
- **Long Tasks**: Operations that block the main thread
- **Session Replay**: Visual playback of user sessions (optional)

## Prerequisites

1. A Datadog account (sign up at [datadoghq.com](https://www.datadoghq.com))
2. Access to create RUM applications in your Datadog organization
3. The CSPM Report Generator project

## Step 1: Create a RUM Application in Datadog

1. Log in to your Datadog account
2. Navigate to **UX Monitoring** > **RUM Applications** > **New Application**
3. Select **JS** as the application type
4. Enter application details:
   - **Application name**: `datadog-cspm-report-generator` (or your preferred name)
   - **Environment**: `development` (or `production` for your production deployment)
5. Click **Create New RUM Application**
6. You'll receive two credentials:
   - **Application ID**: A UUID for your RUM application
   - **Client Token**: A token for browser-side authentication

## Step 2: Configure Environment Variables

Create a `.env` file in the project root (if it doesn't exist) and add the following variables:

```bash
# Datadog RUM Configuration
VITE_DD_RUM_APPLICATION_ID=your_rum_application_id_here
VITE_DD_RUM_CLIENT_TOKEN=your_rum_client_token_here
VITE_DD_SITE=datadoghq.com
VITE_DD_SERVICE=datadog-cspm-report-generator
VITE_DD_ENV=development
VITE_DD_VERSION=1.0.0
```

### Configuration Options

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `VITE_DD_RUM_APPLICATION_ID` | **Yes** | Your RUM application ID from Datadog | None |
| `VITE_DD_RUM_CLIENT_TOKEN` | **Yes** | Your RUM client token from Datadog | None |
| `VITE_DD_SITE` | No | Your Datadog site (e.g., `datadoghq.com`, `datadoghq.eu`) | `datadoghq.com` |
| `VITE_DD_SERVICE` | No | Service name for RUM | `datadog-cspm-report-generator` |
| `VITE_DD_ENV` | No | Environment tag (e.g., `development`, `staging`, `production`) | `development` |
| `VITE_DD_VERSION` | No | Application version for tracking releases | `1.0.0` |

**Note**: The `VITE_` prefix is required for Vite to expose these variables to the browser.

## Step 3: Verify Installation

The RUM SDK is already installed and initialized in your project. You can verify the setup:

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open your browser's developer console
3. You should see a log message:
   ```
   Datadog RUM initialized successfully { applicationId: '...', service: '...', env: '...', version: '...', site: '...' }
   ```

If you see a warning about missing credentials, double-check your `.env` file.

## Step 4: View RUM Data in Datadog

1. Use your application (generate reports, interact with the UI)
2. Navigate to **UX Monitoring** > **RUM Applications** in Datadog
3. Select your application (`datadog-cspm-report-generator`)
4. Explore the dashboards:
   - **Performance**: Page load times, Core Web Vitals
   - **Errors**: JavaScript errors and failed requests
   - **User Sessions**: Individual user journeys
   - **Session Replay**: Visual recordings of user sessions

## Advanced Configuration

### Custom User Context

To track specific users (e.g., after authentication), use the `setRumUser` function:

```typescript
import { setRumUser } from '@services/datadog-rum';

// After user logs in
setRumUser({
  id: 'user-123',
  name: 'John Doe',
  email: 'john.doe@example.com'
});
```

### Custom Context

Add custom attributes to all RUM events:

```typescript
import { addRumContext, removeRumContext } from '@services/datadog-rum';

// Add context
addRumContext('plan', 'enterprise');
addRumContext('region', 'us-east-1');

// Remove context
removeRumContext('region');
```

### Custom Actions

Track specific user actions:

```typescript
import { addRumAction } from '@services/datadog-rum';

// Track a custom action
addRumAction('report_generated', {
  findingsCount: 150,
  region: 'us1',
  duration: 3500
});
```

### Custom Error Tracking

Send custom errors to RUM:

```typescript
import { addRumError } from '@services/datadog-rum';

try {
  // Your code
} catch (error) {
  addRumError(error as Error, {
    context: 'report_generation',
    findingsCount: 150
  });
}
```

## Configuration Options

You can customize RUM behavior by passing options to `initDatadogRum()` in `src/index.tsx`:

```typescript
import { initDatadogRum } from '@services/datadog-rum';

initDatadogRum({
  // Session sampling (0-100) - percentage of sessions to track
  sessionSampleRate: 100,
  
  // Session replay sampling (0-100) - percentage of sessions to record
  sessionReplaySampleRate: 20,
  
  // Track user interactions (clicks, etc.)
  trackUserInteractions: true,
  
  // Track resources (XHR, Fetch, etc.)
  trackResources: true,
  
  // Track long tasks (blocking operations)
  trackLongTasks: true,
  
  // Privacy level for session replay
  defaultPrivacyLevel: 'mask-user-input' // 'allow' | 'mask' | 'mask-user-input'
});
```

### Privacy Levels

- **allow**: Record everything (use with caution)
- **mask**: Mask all text and images
- **mask-user-input**: Mask only form inputs (recommended)

## Production Deployment

When deploying to production:

1. **Update environment variables** in Cloud Run:
   ```bash
   gcloud run services update datadog-cspm-report-generator \
     --update-env-vars VITE_DD_ENV=production,VITE_DD_VERSION=1.0.1
   ```

2. **Add your production URL** to allowed tracing URLs in `src/services/datadog-rum.ts`:
   ```typescript
   allowedTracingUrls: [
     { match: /^https?:\/\/.*\/api\/.*/, propagatorTypes: ['datadog'] },
     { match: 'https://your-service.run.app', propagatorTypes: ['datadog'] }
   ]
   ```

3. **Rebuild and deploy**:
   ```bash
   npm run build
   ./deploy-cloud-run.sh
   ```

4. **Adjust sampling rates** for production to control costs:
   ```typescript
   sessionSampleRate: 100,          // 100% of sessions
   sessionReplaySampleRate: 20,     // Only 20% record replays
   ```

## Integration with Backend APM

The application is configured to automatically correlate frontend RUM traces with backend APM traces. This provides end-to-end visibility from user action to backend API.

**Requirements:**
- Backend APM must be enabled (already configured in `server/tracer.js`)
- The backend must send proper trace headers
- RUM `allowedTracingUrls` must include your API endpoints

## Troubleshooting

### RUM Not Initializing

**Symptom**: Warning in console: "Datadog RUM not initialized: Missing applicationId or clientToken"

**Solution**:
1. Verify `.env` file exists in project root
2. Check that `VITE_DD_RUM_APPLICATION_ID` and `VITE_DD_RUM_CLIENT_TOKEN` are set
3. Restart the dev server (`npm run dev`)

### No Data in Datadog

**Symptom**: No sessions appearing in Datadog RUM dashboard

**Solution**:
1. Check browser console for RUM initialization success message
2. Verify your Datadog site matches the `VITE_DD_SITE` variable
3. Ensure sampling rates are set appropriately (100 for testing)
4. Check browser network tab for outgoing requests to `datadoghq.com`

### Session Replay Not Working

**Symptom**: Sessions recorded but no replay available

**Solution**:
1. Verify `sessionReplaySampleRate` is > 0
2. Check that `datadogRum.startSessionReplayRecording()` is called
3. Ensure privacy level allows recording the content you need

## Cost Considerations

RUM pricing is based on sessions recorded. To optimize costs:

- **Development**: Use 100% sampling for testing
- **Production**: Adjust sampling based on traffic
  - High-traffic sites: 1-10% session replay sampling
  - Medium-traffic sites: 20-50% session replay sampling
  - Low-traffic sites: 100% sampling is fine

Sampling is probabilistic and applied per session, so you'll get a representative sample of your users.

## Resources

- [Datadog RUM Documentation](https://docs.datadoghq.com/real_user_monitoring/)
- [Browser SDK Documentation](https://docs.datadoghq.com/real_user_monitoring/browser/)
- [Session Replay](https://docs.datadoghq.com/real_user_monitoring/session_replay/)
- [RUM & APM Integration](https://docs.datadoghq.com/real_user_monitoring/connect_rum_and_traces/)

## Next Steps

1. ✅ Set up RUM credentials
2. ✅ Verify data is flowing to Datadog
3. 📊 Explore RUM dashboards
4. 🎯 Set up [monitors](https://docs.datadoghq.com/monitors/) for key metrics
5. 🔔 Configure [alerts](https://docs.datadoghq.com/monitors/notify/) for error rates
6. 📈 Create [custom dashboards](https://docs.datadoghq.com/dashboards/) for your team

---

**Need Help?** Check the [Troubleshooting Guide](../troubleshooting/QUICK_TROUBLESHOOT.md) or contact your Datadog support team.



# Datadog APM and Log Correlation Setup

## Overview

The backend service now includes full Datadog APM (Application Performance Monitoring) instrumentation with log correlation. This provides:

- **Distributed Tracing**: Track requests across your application
- **Log Correlation**: Automatically link logs to traces with `trace_id` and `span_id`
- **Runtime Metrics**: CPU, memory, and garbage collection metrics
- **Performance Monitoring**: Identify slow endpoints and bottlenecks
- **Error Tracking**: Automatic error capture and stack traces

## What Was Added

### 1. Dependencies

Added `dd-trace` to `package.json`:
```json
"dd-trace": "^5.31.0"
```

### 2. Tracer Initialization (`server/tracer.js`)

New file that initializes the Datadog tracer with:
- Service name: `datadog-cspm-report-generator-api`
- Environment: `production` (from `DD_ENV`)
- Log injection enabled for correlation
- Runtime metrics enabled
- Configurable via environment variables

**Important**: This file is imported **before** any other modules to ensure proper instrumentation.

### 3. Structured Logging (`server/index.js`)

Added structured logging functions that automatically inject trace context:

```javascript
logger.info('message', { key: 'value' });
logger.error('error message', { error: err.message });
logger.warn('warning message', { context: 'data' });
logger.debug('debug message', { details: 'info' });
```

Each log entry includes:
- `timestamp`: ISO 8601 timestamp
- `level`: info, error, warn, debug
- `message`: Log message
- `dd.trace_id`: Datadog trace ID (for correlation)
- `dd.span_id`: Datadog span ID (for correlation)
- Additional metadata passed as the second argument

### 4. Updated Endpoints

Updated key endpoints to use structured logging:
- `POST /api/findings` - Fetch findings
- `POST /api/findings/count` - Get findings count
- Error handlers

### 5. Environment Variables

The deploy script now sets these Datadog APM environment variables:

| Variable | Value | Description |
|----------|-------|-------------|
| `DD_SERVICE` | `datadog-cspm-report-generator-api` | Service name in APM |
| `DD_ENV` | `production` | Environment tag |
| `DD_VERSION` | `1.0.1` | Version for deployment tracking |
| `DD_SITE` | `datadoghq.com` | Datadog site (change for EU, etc.) |
| `DD_TRACE_ENABLED` | `true` | Enable APM tracing |
| `DD_LOGS_INJECTION` | `true` | Enable log correlation |
| `DD_RUNTIME_METRICS_ENABLED` | `true` | Enable runtime metrics |

## How to View in Datadog

### 1. APM Traces

Navigate to: **APM > Traces**
- Filter by service: `datadog-cspm-report-generator-api`
- View distributed traces for each request
- See timing breakdown for external API calls (Datadog API, Gemini API)

### 2. Logs with Correlation

Navigate to: **Logs**
- Logs automatically include `trace_id` and `span_id`
- Click on a log to see the "View Trace" link
- Jump directly from logs to the related APM trace

### 3. Service Map

Navigate to: **APM > Service Map**
- See your service and its dependencies
- View calls to Datadog API
- Identify performance bottlenecks

### 4. Runtime Metrics

Navigate to: **APM > Service > Runtime Metrics**
- CPU usage
- Memory consumption
- Garbage collection stats
- Thread count

## Log Format Example

Logs are output as JSON for easy parsing by Datadog:

```json
{
  "timestamp": "2025-11-15T16:30:45.123Z",
  "level": "info",
  "message": "Fetching CSPM findings",
  "dd": {
    "trace_id": "1234567890123456789",
    "span_id": "9876543210987654321"
  },
  "region": "us1",
  "limit": 1000,
  "keyType": "default",
  "operation": "fetch_findings"
}
```

## Custom Instrumentation

To add custom spans for specific operations:

```javascript
import tracer from './tracer.js';

// Create a custom span
const span = tracer.startSpan('custom.operation');
span.setTag('custom.tag', 'value');

try {
  // Your code here
  const result = await someOperation();
  span.setTag('result.count', result.length);
} catch (error) {
  span.setTag('error', true);
  span.setTag('error.message', error.message);
  throw error;
} finally {
  span.finish();
}
```

## Performance Considerations

- **Minimal Overhead**: dd-trace adds ~1-2% overhead
- **Async by Default**: Traces are sent asynchronously
- **Sampling**: Currently set to 100% (adjustable via `DD_TRACE_SAMPLE_RATE`)

## Troubleshooting

### Enable Debug Mode

Set environment variable:
```bash
DD_TRACE_DEBUG=true
```

This will output detailed tracing information to help diagnose issues.

### Verify Tracer is Running

Check the startup logs:
```
✓ Datadog APM tracer initialized
  Service: datadog-cspm-report-generator-api
  Environment: production
  Version: 1.0.1
```

### Check Datadog Agent Connection

For Cloud Run, traces are sent directly to Datadog (agentless mode). Verify `DD_SITE` is correct for your region:
- US: `datadoghq.com`
- EU: `datadoghq.eu`
- US3: `us3.datadoghq.com`
- US5: `us5.datadoghq.com`
- AP1: `ap1.datadoghq.com`
- GOV: `ddog-gov.com`

## Next Steps

1. **Deploy**: Run `./deploy-cloud-run.sh` to deploy with APM enabled
2. **Generate Traffic**: Use the application to generate traces
3. **View in Datadog**: Check APM and Logs sections
4. **Set Up Monitors**: Create monitors for slow endpoints or errors
5. **Dashboard**: Create custom dashboards with APM metrics

## References

- [Datadog APM Documentation](https://docs.datadoghq.com/tracing/)
- [dd-trace-js GitHub](https://github.com/DataDog/dd-trace-js)
- [Log Correlation](https://docs.datadoghq.com/tracing/other_telemetry/connect_logs_and_traces/nodejs/)
- [Custom Instrumentation](https://docs.datadoghq.com/tracing/trace_collection/custom_instrumentation/nodejs/)


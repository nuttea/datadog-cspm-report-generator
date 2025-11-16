# Datadog MCP Investigation Findings

## Research Conducted

Used Datadog MCP tools to investigate:
1. Cloud Run Datadog agent integration
2. Node.js logging SDK support for APM trace correlation

## Key Findings from Datadog Documentation

### 1. Cloud Run APM Integration ❗IMPORTANT

**What We Learned:**
- ❌ **dd-trace does NOT support agentless mode** - traces cannot be sent directly to Datadog API
- ✅ **Datadog Agent is required** - even in serverless environments
- ✅ **For Cloud Run: Use the `serverless-init` sidecar container**
  - Image: `gcr.io/datadoghq/serverless-init:latest`
  - Acts as the Datadog Agent in Cloud Run environment
  - Forwards traces, logs, and metrics to Datadog

**Source**: [Datadog Cloud Run Documentation](https://docs.datadoghq.com/serverless/google_cloud_run/containers/sidecar/nodejs/)

### 2. Node.js Log Correlation with APM

**What We Learned:**
- ✅ **Supported logging libraries with automatic trace injection**:
  - Winston ✅ (Now implemented)
  - Pino
  - Bunyan
  - Paperplane

- ❌ **Manual trace injection** (our previous approach):
  - Works but not recommended
  - More code to maintain
  - No automatic updates

- ✅ **Requirements for automatic correlation**:
  - Use one of the supported loggers
  - Output logs in JSON format
  - Enable `logInjection: true` in dd-trace init
  - Set `DD_LOGS_INJECTION=true` environment variable

**Source**: [Node.js Log Correlation Documentation](https://docs.datadoghq.com/tracing/other_telemetry/connect_logs_and_traces/nodejs/)

## Changes Made Based on Findings

### 1. ✅ Added Winston Logger
**Before:**
```javascript
// Manual trace injection
function log(level, message, meta = {}) {
  const span = tracer.scope().active();
  const traceContext = span ? {
    dd: {
      trace_id: span.context().toTraceId(),
      span_id: span.context().toSpanId(),
    }
  } : {};
  // ... manual JSON construction
}
```

**After:**
```javascript
// Winston with automatic trace injection
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  // ... dd-trace automatically injects trace_id and span_id
});
```

**Benefits:**
- ✅ Automatic trace ID injection (no manual code)
- ✅ Standardized JSON format
- ✅ Better error handling
- ✅ Production-ready logging

### 2. 📝 Created Sidecar Deployment Guide
Created comprehensive documentation: `DATADOG_CLOUD_RUN_SIDECAR.md`

**Includes:**
- Three deployment methods (gcloud CLI, YAML, Console)
- Complete YAML example
- Troubleshooting guide
- Cost considerations
- Verification steps

### 3. ✅ Updated Dependencies
Added to `package.json`:
- `winston@^3.17.0` - For automatic log correlation

## Current Architecture Status

### ✅ Working (Without Sidecar):
- dd-trace initialized and configured
- Winston logger with JSON output
- Log injection enabled (`logInjection: true`)
- Structured logging throughout application
- Environment variables configured

### ⚠️ Pending (Requires Deployment):
- **Datadog sidecar container** - Needed for trace forwarding to Datadog
- **Shared volume** - For log file forwarding (optional)

## Why the Sidecar is Essential

According to Datadog documentation:

> "While you can use dd-trace standalone for trace collection, the serverless-init sidecar is recommended for these reasons:
> - It forwards traces, logs, and metrics to Datadog
> - It supports log correlation and DogStatsD-based custom metrics
> - It is the method recommended and officially supported by Datadog"

### Without Sidecar:
- ❌ Traces stay in the application (cannot reach Datadog)
- ❌ No APM data in Datadog dashboard
- ❌ No distributed tracing
- ❌ Logs not forwarded

### With Sidecar:
- ✅ Traces forwarded to Datadog APM
- ✅ Full distributed tracing
- ✅ Log correlation in Datadog
- ✅ Runtime metrics
- ✅ Custom metrics support

## Log Format Example

With Winston + dd-trace automatic injection:

```json
{
  "timestamp": "2025-11-15T16:30:45.123Z",
  "level": "info",
  "message": "Fetching CSPM findings",
  "service": "datadog-cspm-report-generator-api",
  "env": "production",
  "dd": {
    "trace_id": "1234567890123456789",
    "span_id": "9876543210987654321",
    "service": "datadog-cspm-report-generator-api"
  },
  "region": "us1",
  "limit": 1000,
  "keyType": "default",
  "operation": "fetch_findings"
}
```

Note: `dd.trace_id` and `dd.span_id` are **automatically injected** by dd-trace!

## Next Steps to Enable Full Observability

### Immediate:
1. ✅ Code updated with Winston logger
2. ✅ Dependencies installed
3. ✅ Documentation created

### Required for Production:
1. 🔄 **Deploy with Datadog sidecar** (see `DATADOG_CLOUD_RUN_SIDECAR.md`)
   - Add sidecar container to Cloud Run service
   - Configure shared volume for logs
   - Set required environment variables

2. 🔄 **Verify in Datadog**
   - Check APM → Traces
   - Check Logs with correlation
   - View Service Map
   - Monitor runtime metrics

3. 🔄 **Set up monitoring**
   - Create monitors for errors
   - Set up SLOs
   - Build custom dashboards

## References

All information sourced from official Datadog documentation via Datadog MCP:

1. [Google Cloud Run Serverless Instrumentation](https://docs.datadoghq.com/serverless/google_cloud_run/functions/)
2. [Node.js APM with Sidecar](https://docs.datadoghq.com/serverless/google_cloud_run/containers/sidecar/nodejs/)
3. [Node.js Log Correlation](https://docs.datadoghq.com/tracing/other_telemetry/connect_logs_and_traces/nodejs/)
4. [Data Intake Documentation](https://docs.datadoghq.com/partners/getting_started/data-intake/)

## Summary

✅ **Code is ready** - Winston logger with automatic trace correlation  
⚠️ **Deployment needed** - Add Datadog sidecar to Cloud Run  
📚 **Documentation complete** - Follow `DATADOG_CLOUD_RUN_SIDECAR.md` for deployment

The application is now instrumented correctly according to Datadog best practices. The final step is deploying with the sidecar container to enable full observability in Datadog! 🚀


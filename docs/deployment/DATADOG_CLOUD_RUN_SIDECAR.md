# Datadog Sidecar Setup for Google Cloud Run

## Overview

Based on Datadog documentation, the **recommended** way to instrument Cloud Run services is to use the **Datadog serverless-init sidecar container**. This sidecar:

- ✅ Forwards traces, logs, and metrics to Datadog
- ✅ Handles trace correlation automatically
- ✅ Supports DogStatsD for custom metrics
- ✅ Is officially supported by Datadog

## Current Implementation Status

### ✅ What We Have:
- `dd-trace` installed and initialized
- Winston logger with JSON formatting
- Automatic trace correlation enabled (`logInjection: true`)
- Environment variables configured

### 🔄 What's Missing:
- Datadog serverless-init sidecar container
- Shared volume for log forwarding

## Why Use the Sidecar?

According to Datadog documentation:

> **Without the sidecar**: dd-trace cannot send traces directly to Datadog. The Datadog Agent is required.
> 
> **With the sidecar**: The serverless-init container acts as the agent, forwarding traces, logs, and metrics to Datadog seamlessly.

## How to Add the Sidecar

### Option 1: Using gcloud CLI (Recommended)

Update the deploy script to include the sidecar container:

```bash
# Deploy with sidecar
gcloud run deploy $SERVICE_NAME_BACKEND \
    --image gcr.io/$PROJECT_ID/$SERVICE_NAME_BACKEND:latest \
    --platform managed \
    --region $REGION \
    --execution-environment gen2 \
    --port 8080 \
    --set-env-vars="NODE_ENV=production,FRONTEND_URL=$FRONTEND_URL,DD_SERVICE=datadog-cspm-report-generator-api,DD_ENV=production,DD_VERSION=1.0.1,DD_SITE=datadoghq.com,DD_TRACE_ENABLED=true,DD_LOGS_INJECTION=true,DD_RUNTIME_METRICS_ENABLED=true,DD_SERVERLESS_LOG_PATH=/shared-volume/logs/app.log" \
    --set-secrets="DD_API_KEY=DD_API_KEY:latest,DD_APP_KEY=DD_APP_KEY:latest,GEMINI_API_KEY=GEMINI_API_KEY:latest" \
    --memory 512Mi \
    --cpu 1 \
    --min-instances 0 \
    --max-instances 10 \
    --timeout 300 \
    --add-volume name=shared-logs,type=in-memory,size=512Mi \
    --add-volume-mount volume=shared-logs,mount-path=/shared-volume \
    --container $SERVICE_NAME_BACKEND \
    --sidecar gcr.io/datadoghq/serverless-init:latest \
    --sidecar-container-name dd-sidecar \
    --sidecar-env-vars DD_API_KEY=secretRef:DD_API_KEY:latest,DD_SITE=datadoghq.com,DD_SERVICE=datadog-cspm-report-generator-api,DD_ENV=production,DD_SERVERLESS_LOG_PATH=/shared-volume/logs/app.log \
    --sidecar-volume-mounts volume=shared-logs,mount-path=/shared-volume \
    --sidecar-memory 256Mi \
    --sidecar-startup-probe initial-delay-seconds=5,timeout-seconds=3,period-seconds=10,failure-threshold=3
```

### Option 2: Using YAML Configuration

Create a `cloud-run-backend.yaml`:

```yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: datadog-cspm-report-generator-api
  labels:
    cloud.googleapis.com/location: us-central1
spec:
  template:
    metadata:
      annotations:
        run.googleapis.com/execution-environment: gen2
    spec:
      containers:
      # Main application container
      - name: app
        image: gcr.io/YOUR_PROJECT/datadog-cspm-report-generator-api:latest
        ports:
        - name: http1
          containerPort: 8080
        env:
        - name: NODE_ENV
          value: "production"
        - name: DD_SERVICE
          value: "datadog-cspm-report-generator-api"
        - name: DD_ENV
          value: "production"
        - name: DD_VERSION
          value: "1.0.1"
        - name: DD_SITE
          value: "datadoghq.com"
        - name: DD_TRACE_ENABLED
          value: "true"
        - name: DD_LOGS_INJECTION
          value: "true"
        - name: DD_RUNTIME_METRICS_ENABLED
          value: "true"
        - name: DD_SERVERLESS_LOG_PATH
          value: "/shared-volume/logs/app.log"
        - name: NODE_OPTIONS
          value: "--require dd-trace/init"
        - name: DD_API_KEY
          valueFrom:
            secretKeyRef:
              name: DD_API_KEY
              key: latest
        - name: DD_APP_KEY
          valueFrom:
            secretKeyRef:
              name: DD_APP_KEY
              key: latest
        - name: GEMINI_API_KEY
          valueFrom:
            secretKeyRef:
              name: GEMINI_API_KEY
              key: latest
        resources:
          limits:
            cpu: "1000m"
            memory: "512Mi"
        volumeMounts:
        - name: shared-logs
          mountPath: /shared-volume
        
      # Datadog sidecar container
      - name: dd-sidecar
        image: gcr.io/datadoghq/serverless-init:latest
        env:
        - name: DD_API_KEY
          valueFrom:
            secretKeyRef:
              name: DD_API_KEY
              key: latest
        - name: DD_SITE
          value: "datadoghq.com"
        - name: DD_SERVICE
          value: "datadog-cspm-report-generator-api"
        - name: DD_ENV
          value: "production"
        - name: DD_SERVERLESS_LOG_PATH
          value: "/shared-volume/logs/app.log"
        resources:
          limits:
            cpu: "500m"
            memory: "256Mi"
        volumeMounts:
        - name: shared-logs
          mountPath: /shared-volume
        startupProbe:
          initialDelaySeconds: 5
          timeoutSeconds: 3
          periodSeconds: 10
          failureThreshold: 3
          tcpSocket:
            port: 8126
      
      volumes:
      - name: shared-logs
        emptyDir:
          medium: Memory
          sizeLimit: 512Mi
```

Then deploy:

```bash
gcloud run services replace cloud-run-backend.yaml --region=us-central1
```

### Option 3: Using Cloud Console

1. Go to Cloud Run in GCP Console
2. Select your service
3. Click "Edit & Deploy New Revision"
4. Under "Container(s)" → Click "Add Container"
5. Add sidecar:
   - **Container image**: `gcr.io/datadoghq/serverless-init:latest`
   - **Container name**: `dd-sidecar`
   - **Memory**: 256 MiB
   - **CPU**: 0.5
6. Add environment variables to sidecar:
   - `DD_API_KEY`: (reference secret)
   - `DD_SITE`: `datadoghq.com`
   - `DD_SERVICE`: `datadog-cspm-report-generator-api`
   - `DD_ENV`: `production`
   - `DD_SERVERLESS_LOG_PATH`: `/shared-volume/logs/app.log`
7. Under "Volumes" → Add volume:
   - **Type**: In-memory
   - **Name**: `shared-logs`
   - **Size**: 512 MiB
8. Mount volume to both containers:
   - App container: `/shared-volume`
   - Sidecar container: `/shared-volume`
9. Click "Deploy"

## Application Code Updates

### Update Winston to Write to Shared Volume (Optional)

If you want log forwarding through the sidecar, update the logger:

```javascript
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    // Console output (for Cloud Run native logs)
    new winston.transports.Console({
      format: winston.format.json(),
    }),
    // File output (for Datadog sidecar)
    new winston.transports.File({
      filename: process.env.DD_SERVERLESS_LOG_PATH || '/shared-volume/logs/app.log',
      format: winston.format.json(),
    }),
  ],
});
```

## Verification

After deploying with the sidecar:

1. **Check traces in Datadog APM**:
   - Navigate to APM → Traces
   - Filter by service: `datadog-cspm-report-generator-api`
   - You should see traces within a few minutes

2. **Check logs with correlation**:
   - Navigate to Logs
   - Search for: `service:datadog-cspm-report-generator-api`
   - Click on a log → You should see "View Trace" link

3. **Check runtime metrics**:
   - Navigate to APM → Service → Runtime Metrics
   - You should see CPU, memory, GC stats

4. **Check Cloud Run logs**:
   ```bash
   gcloud run services logs read $SERVICE_NAME_BACKEND --region=$REGION
   ```
   Look for Datadog sidecar startup messages

## Troubleshooting

### Traces Not Appearing

- Verify DD_API_KEY is correct
- Check DD_SITE matches your Datadog region
- Ensure sidecar container is running (check Cloud Run console)
- Enable debug mode: `DD_TRACE_DEBUG=true`

### Logs Not Correlating

- Verify `DD_LOGS_INJECTION=true` is set
- Ensure Winston outputs JSON format
- Check that logs include `dd.trace_id` field
- Verify shared volume is mounted correctly

### Sidecar Container Issues

- Check startup probe is configured
- Verify sidecar has access to DD_API_KEY secret
- Ensure sufficient memory allocated (256Mi minimum)

## Cost Considerations

- **Sidecar overhead**: ~$2-5/month for a low-traffic service
- **Memory**: Sidecar uses 256Mi (included in Cloud Run pricing)
- **CPU**: Sidecar uses minimal CPU when idle

## Next Steps

1. Deploy with sidecar using one of the methods above
2. Generate some traffic to your service
3. View traces and logs in Datadog (wait 1-2 minutes)
4. Set up monitors for errors and performance
5. Create custom dashboards

## References

- [Datadog Cloud Run Node.js Sidecar Documentation](https://docs.datadoghq.com/serverless/google_cloud_run/containers/sidecar/nodejs/)
- [Node.js Log Correlation](https://docs.datadoghq.com/tracing/other_telemetry/connect_logs_and_traces/nodejs/)
- [Google Cloud Run Multi-container Support](https://cloud.google.com/run/docs/configuring/services/containers)


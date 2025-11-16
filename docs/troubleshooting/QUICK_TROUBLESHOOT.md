# Quick Troubleshooting Guide - "Get Findings" Error

## 🔍 Step 1: Run Troubleshooting Script

```bash
export GCP_PROJECT_ID="your-project-id"
export GCP_REGION="us-central1"
./troubleshoot-sidecar.sh
```

This will check:
- ✅ Service accessibility
- ✅ Health endpoints
- ✅ Backend connectivity
- ✅ Recent logs
- ✅ Error logs

## 🔍 Step 2: Check Specific Error

### A. View Live Logs

Open two terminals:

**Terminal 1 - Backend logs**:
```bash
gcloud logging tail "resource.labels.service_name=datadog-cspm-report-generator AND labels.container_name=backend-sidecar"
```

**Terminal 2 - nginx logs**:
```bash
gcloud logging tail "resource.labels.service_name=datadog-cspm-report-generator AND labels.container_name=nginx-main"
```

Then **click "Get Findings"** in the webapp and watch the logs in real-time.

### B. Check Browser Console

1. Open browser DevTools (F12)
2. Go to **Console** tab
3. Click "Get Findings"
4. Look for JavaScript errors

### C. Check Network Tab

1. Open browser DevTools (F12)
2. Go to **Network** tab
3. Click "Get Findings"
4. Find the failing request (likely `/api/findings` or `/api/findings/count`)
5. Check:
   - **Status code**: 404? 502? 500? 403?
   - **Response**: What error message?
   - **Headers**: Are they correct?

## 🐛 Common Issues & Solutions

### Issue 1: 502 Bad Gateway

**Symptom**: Browser shows 502 error when clicking "Get Findings"

**Cause**: nginx cannot reach backend on localhost:3002

**Solution**: Check if backend is running:
```bash
# Test backend health
curl https://your-service-url.run.app/backend-health

# If it fails, check logs
gcloud logging read "resource.labels.service_name=datadog-cspm-report-generator AND labels.container_name=backend-sidecar" --limit=50
```

### Issue 2: 404 Not Found

**Symptom**: `/api/findings` returns 404

**Cause**: nginx routing issue or backend not listening on correct path

**Solution**: Check nginx config:
```bash
# Verify nginx is proxying correctly
curl https://your-service-url.run.app/backend-health

# Check if it's just the path
curl -X POST https://your-service-url.run.app/api/findings/count \
  -H "Content-Type: application/json" \
  -d '{"region":"us1"}'
```

### Issue 3: 400/401 Bad Request

**Symptom**: API returns 400 or 401 error

**Cause**: Missing or invalid API keys

**Solution**: Check the request payload in browser Network tab. Make sure:
- `apiKey` is provided
- `appKey` is provided
- `region` is valid (us1, us3, us5, eu1, ap1, gov)

### Issue 4: CORS Error

**Symptom**: Browser console shows CORS error

**Cause**: Backend CORS configuration issue

**Solution**: CORS should not be an issue with sidecar (same origin), but check:
```bash
# View backend CORS logs
gcloud logging read "resource.labels.service_name=datadog-cspm-report-generator AND textPayload:'CORS'" --limit=20
```

### Issue 5: Timeout

**Symptom**: Request times out after 30+ seconds

**Cause**: Backend taking too long or not responding

**Solution**: 
1. Check if backend is processing:
   ```bash
   gcloud logging tail "resource.labels.service_name=datadog-cspm-report-generator AND labels.container_name=backend-sidecar"
   ```
2. Try with smaller limit in the request

## 🔧 Debug Commands

### Get Service URL
```bash
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='value(status.url)'
```

### Test Backend Directly (if you've allowed it)
```bash
SERVICE_URL="your-service-url"

# Test health
curl $SERVICE_URL/health

# Test backend health through nginx
curl $SERVICE_URL/backend-health

# Test API with dummy data
curl -X POST $SERVICE_URL/api/findings/count \
  -H "Content-Type: application/json" \
  -d '{"apiKey":"test","appKey":"test","region":"us1"}'
```

### View All Recent Logs
```bash
gcloud logging read "resource.labels.service_name=datadog-cspm-report-generator" \
  --limit=100 \
  --format="table(timestamp,labels.container_name,severity,textPayload)"
```

### View Only Errors
```bash
gcloud logging read "resource.labels.service_name=datadog-cspm-report-generator AND severity>=ERROR" \
  --limit=50
```

### Check Container Status
```bash
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format=yaml
```

## 📊 Expected Behavior

### Successful Request Flow

1. **User clicks "Get Findings"**
   - Browser sends POST to `/api/findings`

2. **nginx receives request**
   - Logs: Request received on port 8080
   - Proxies to `localhost:3002/api/findings`

3. **Backend processes request**
   - Logs: `[API] /api/findings - Request received`
   - Validates API keys
   - Calls Datadog API
   - Returns findings

4. **Response returned**
   - Backend → nginx → Browser
   - Status: 200 OK
   - Body: Array of findings

### What to Look For in Logs

**Good nginx log**:
```
GET /backend-health → 200 OK
POST /api/findings → proxied to localhost:3002
```

**Good backend log**:
```
[API] /api/findings - Request received from: 127.0.0.1
Fetching CSPM findings region=us1 limit=1000
✅ Server running on: http://localhost:3002
```

**Bad nginx log** (backend unreachable):
```
upstream connect error or timeout
502 Bad Gateway
```

**Bad backend log** (startup issue):
```
Error: Cannot find module
EADDRINUSE: port 3002 already in use
```

## 🚨 Emergency Commands

If nothing works, redeploy:

```bash
# Redeploy the service
./deploy-cloud-run-sidecar.sh

# Or if that fails, delete and recreate
gcloud run services delete datadog-cspm-report-generator \
  --region=us-central1 \
  --quiet

./deploy-cloud-run-sidecar.sh
```

## 💡 Pro Tips

1. **Always check browser console first** - It shows JavaScript errors
2. **Use Network tab** - Shows actual HTTP requests/responses
3. **Tail logs while testing** - Real-time feedback
4. **Test backend health** - Confirms nginx can reach backend
5. **Check one thing at a time** - Isolate the issue

## 📞 Need More Help?

Run the full troubleshooting script:
```bash
./troubleshoot-sidecar.sh
```

It will give you a comprehensive health check and suggestions.


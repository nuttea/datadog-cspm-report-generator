# Nginx → Backend Authentication - Quick Reference

## The Problem

**Your nginx cannot forward to an authenticated backend** because it doesn't send Cloud Run identity tokens.

```nginx
# Current nginx.conf - NO authentication headers!
location /api/ {
    proxy_pass ${BACKEND_URL}/api/;
    proxy_set_header Host $host;
    # ❌ Missing: Authorization header with identity token
}
```

**Result**: If backend doesn't allow `allUsers` → **403 Forbidden** ❌

---

## Quick Answer: Allow allUsers (Recommended) ✅

Your backend **already has strong security**, so allowing `allUsers` is safe:

### Deploy Backend with allUsers

```bash
gcloud run services add-iam-policy-binding datadog-cspm-report-generator-api \
  --region=us-central1 \
  --member='allUsers' \
  --role='roles/run.invoker'
```

### Deploy Frontend with allUsers

```bash
gcloud run services add-iam-policy-binding datadog-cspm-report-generator \
  --region=us-central1 \
  --member='allUsers' \
  --role='roles/run.invoker'
```

---

## Why This is Secure

Your backend has **6 security layers**:

1. ✅ **HTTPS** - All traffic encrypted
2. ✅ **CORS** - Only frontend URL can call (blocks curl, Postman, other sites)
3. ✅ **Rate Limiting** - Max 50 requests/15min per IP
4. ✅ **Request Validation** - Schema validation with Zod
5. ✅ **API Key Validation** - Validates Datadog credentials
6. ✅ **Datadog API** - Final validation by Datadog

**Even with `allUsers`**, the backend is protected by application-level security!

---

## Test Your Setup

Run the test script:

```bash
export GCP_PROJECT_ID="your-project-id"
export GCP_REGION="us-central1"
./test-frontend-backend-connection.sh
```

This checks:
- ✅ Frontend accessibility
- ✅ Backend direct access
- ✅ Backend through nginx proxy
- ✅ IAM policy configuration

---

## Manual Testing

### Test 1: Backend Direct Access

```bash
# Get your backend URL
BACKEND_URL="https://datadog-cspm-report-generator-api-XXXXXX.us-central1.run.app"

# Test health endpoint
curl $BACKEND_URL/api/health

# Expected if allUsers: "OK"
# Expected if NO allUsers: 403 Forbidden
```

### Test 2: Through Nginx Proxy

```bash
# Get your frontend URL
FRONTEND_URL="https://datadog-cspm-report-generator-XXXXXX.us-central1.run.app"

# Test health endpoint through proxy
curl $FRONTEND_URL/api/health

# Expected if backend allows allUsers: "OK"
# Expected if backend NO allUsers: 502/403
```

### Test 3: Browser DevTools

1. Open frontend in browser
2. Press F12 → Network tab
3. Generate a report
4. Check `/api/findings` request:
   - ✅ Status 200 → Working!
   - ❌ Status 403 → Backend needs allUsers
   - ❌ Status 502 → Backend unreachable

---

## Troubleshooting

### Problem: 403 on /api/ requests

**Cause**: Backend doesn't allow allUsers

**Solution**:
```bash
gcloud run services add-iam-policy-binding datadog-cspm-report-generator-api \
  --region=us-central1 --member='allUsers' --role='roles/run.invoker'
```

### Problem: CORS errors

**Cause**: Backend `FRONTEND_URL` doesn't match actual frontend URL

**Check current value**:
```bash
gcloud run services describe datadog-cspm-report-generator-api \
  --region=us-central1 \
  --format='value(spec.template.spec.containers[0].env.filter(name:FRONTEND_URL).value)'
```

**Update if wrong**:
```bash
gcloud run services update datadog-cspm-report-generator-api \
  --region=us-central1 \
  --set-env-vars="FRONTEND_URL=https://your-correct-frontend-url.run.app"
```

### Problem: "Cannot reach backend"

**Check nginx config has correct BACKEND_URL**:
```bash
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='value(spec.template.spec.containers[0].env.filter(name:BACKEND_URL).value)'
```

---

## Complete Deployment Flow

1. **Set environment variables**:
   ```bash
   export GCP_PROJECT_ID="your-project-id"
   export GCP_REGION="us-central1"
   export DD_API_KEY="your-dd-api-key"
   export DD_APP_KEY="your-dd-app-key"
   export GEMINI_API_KEY="your-gemini-key"
   ```

2. **Deploy services**:
   ```bash
   ./deploy-cloud-run.sh
   ```

3. **Allow public access (both services)**:
   ```bash
   # Backend
   gcloud run services add-iam-policy-binding datadog-cspm-report-generator-api \
     --region=$GCP_REGION --member='allUsers' --role='roles/run.invoker'
   
   # Frontend
   gcloud run services add-iam-policy-binding datadog-cspm-report-generator \
     --region=$GCP_REGION --member='allUsers' --role='roles/run.invoker'
   ```

4. **Test**:
   ```bash
   ./test-frontend-backend-connection.sh
   ```

5. **Open in browser**:
   ```bash
   # Get frontend URL
   gcloud run services describe datadog-cspm-report-generator \
     --region=$GCP_REGION \
     --format='value(status.url)'
   ```

---

## Alternative: Identity Token Proxy (Complex)

If you **must** keep backend without allUsers, you need to:

1. Replace nginx with Node.js proxy
2. Fetch Cloud Run identity tokens using GoogleAuth
3. Add `Authorization: Bearer <token>` header
4. Handle token expiration/refresh

**See**: `docs/deployment/NGINX_BACKEND_AUTH.md` for implementation details

**Downsides**:
- ❌ More complex code
- ❌ Token fetching adds latency (~50-200ms)
- ❌ Token refresh logic needed
- ❌ More dependencies
- ❌ Harder to debug

**Only use if**:
- Compliance requires service-to-service authentication
- Zero-trust network requirements

---

## Decision Matrix

| Factor | allUsers (Recommended) | Identity Token Proxy |
|--------|------------------------|---------------------|
| **Complexity** | ⭐ Simple | ⭐⭐⭐⭐ Complex |
| **Performance** | ⭐⭐⭐⭐⭐ Fast | ⭐⭐⭐ Slower |
| **Security** | ⭐⭐⭐⭐⭐ App-level | ⭐⭐⭐⭐⭐ Cloud Run + App |
| **Maintenance** | ⭐⭐⭐⭐⭐ Easy | ⭐⭐ Hard |
| **Cost** | ⭐⭐⭐⭐⭐ Low | ⭐⭐⭐ Higher (token fetching) |

**Verdict**: Use **allUsers** with application security ✅

---

## Architecture Diagram

```
User → Frontend (nginx, allUsers) → Backend (Node.js, allUsers) → Datadog API
             │                            │
             │                            └─ CORS: Only frontend
             └─ Simple proxy                 Rate limit: 50/15min
                No auth needed              API key validation
                                            Request validation
```

---

## Quick Commands Cheatsheet

```bash
# Check if service allows allUsers
gcloud run services get-iam-policy SERVICE_NAME --region=REGION

# Allow allUsers
gcloud run services add-iam-policy-binding SERVICE_NAME \
  --region=REGION --member='allUsers' --role='roles/run.invoker'

# Remove allUsers (if needed)
gcloud run services remove-iam-policy-binding SERVICE_NAME \
  --region=REGION --member='allUsers' --role='roles/run.invoker'

# Check environment variables
gcloud run services describe SERVICE_NAME --region=REGION \
  --format='value(spec.template.spec.containers[0].env)'

# Update environment variable
gcloud run services update SERVICE_NAME --region=REGION \
  --set-env-vars="KEY=VALUE"

# Get service URL
gcloud run services describe SERVICE_NAME --region=REGION \
  --format='value(status.url)'

# View logs
gcloud logging read "resource.type=cloud_run_revision AND \
  resource.labels.service_name=SERVICE_NAME" --limit=50 --format=json
```

---

## Related Documentation

- **Detailed Guide**: `docs/deployment/NGINX_BACKEND_AUTH.md`
- **Flow Diagrams**: `docs/architecture/diagrams/nginx-backend-auth-flow.md`
- **Deployment Guide**: `docs/deployment/CLOUD_RUN_DEPLOYMENT.md`
- **Test Script**: `test-frontend-backend-connection.sh`

---

## Summary

✅ **Recommended**: Allow `allUsers` on both frontend and backend
- Backend has strong application-level security (CORS, rate limiting, validation)
- Simple nginx proxy (no custom code)
- Fast performance (no token overhead)
- Easy to maintain

❌ **Not Recommended**: Identity token proxy
- Only if compliance requires it
- Adds significant complexity
- Slower due to token fetching
- More maintenance overhead

**Action**: Run `./test-frontend-backend-connection.sh` to check your current setup!


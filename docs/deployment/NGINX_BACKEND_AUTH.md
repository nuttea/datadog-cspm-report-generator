# Nginx to Authenticated Backend - Configuration Guide

## Problem Statement

When deploying separate frontend (nginx) and backend services on Cloud Run, you need to decide how to handle authentication between them. The current nginx configuration **does not include Cloud Run identity tokens**, which means it cannot reach backend services that require authentication.

## Current Nginx Configuration

The current `nginx.conf` proxies requests but only forwards standard HTTP headers:

```nginx
location /api/ {
    proxy_pass ${BACKEND_URL}/api/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    
    # ... timeout and buffer settings ...
}
```

**Missing**: `Authorization: Bearer <identity-token>` header required for authenticated Cloud Run services.

## The Issue

```
┌─────────┐          ┌──────────────┐          ┌─────────────┐
│  User   │─────────>│   Frontend   │─────X────>│   Backend   │
│         │  HTTPS   │    (nginx)   │   403    │  (Node.js)  │
└─────────┘          └──────────────┘          └─────────────┘
                            │                          │
                            │                          │
                      No Auth Token            Requires Auth
                                               (no allUsers)
```

If the backend service:
- ❌ Does NOT allow `allUsers` (requires authentication)
- ❌ Nginx does NOT send identity tokens

Then: **403 Forbidden** - nginx cannot reach backend!

## Solution Options

### ✅ Option 1: Allow allUsers on Backend (Recommended)

**Best for your use case** because the backend already has strong application-level security:

#### Backend Security Features ✅
- **CORS validation**: Only accepts requests from `FRONTEND_URL` origin
- **Rate limiting**: 50 API requests per 15 minutes per IP
- **API key validation**: Validates Datadog API keys from requests
- **Request validation**: Schema validation with Zod
- **Secret management**: API keys stored in Google Secret Manager

#### Architecture
```
┌─────────┐          ┌──────────────┐          ┌─────────────┐
│  User   │─────────>│   Frontend   │─────────>│   Backend   │
│         │  HTTPS   │    (nginx)   │   HTTP   │  (Node.js)  │
└─────────┘          └──────────────┘          └─────────────┘
                            │                          │
                      Simple Proxy              App-Level Auth
                      No Auth Token            (CORS, Rate Limit,
                                                API Keys, etc.)
```

#### Implementation

1. **Allow allUsers on backend**:
```bash
gcloud run services add-iam-policy-binding datadog-cspm-report-generator-api \
  --region=us-central1 \
  --member='allUsers' \
  --role='roles/run.invoker'
```

2. **Keep frontend with allUsers** (already public):
```bash
gcloud run services add-iam-policy-binding datadog-cspm-report-generator \
  --region=us-central1 \
  --member='allUsers' \
  --role='roles/run.invoker'
```

3. **Verify deployment script** sets correct CORS origin:
```bash
# deploy-cloud-run.sh already does this:
--set-env-vars="FRONTEND_URL=$FRONTEND_URL"
```

#### Security Layers
1. ✅ **Cloud Run IAM**: Publicly accessible (allUsers)
2. ✅ **CORS**: Only frontend URL can make requests
3. ✅ **Rate Limiting**: Prevents abuse (50 req/15min)
4. ✅ **API Key Validation**: Validates Datadog credentials
5. ✅ **Request Validation**: Validates request payloads
6. ✅ **HTTPS**: All traffic encrypted

### ⚠️ Option 2: Identity Token Proxy (Complex)

If you **must** restrict backend to authenticated calls only, you need to replace nginx with a custom proxy.

#### Architecture
```
┌─────────┐     ┌──────────────┐     ┌─────────────┐
│  User   │────>│   Frontend   │────>│   Backend   │
│         │     │  (Node Proxy)│     │  (Node.js)  │
└─────────┘     └──────────────┘     └─────────────┘
                       │                     │
                 Fetches Token        Requires Auth
                 Adds Auth Header     (no allUsers)
```

#### Implementation Steps

1. **Create token-fetching proxy** (replace nginx):

```dockerfile
# Dockerfile.frontend
FROM node:20-slim

WORKDIR /app

# Install dependencies
COPY proxy-package.json package.json
RUN npm ci --production

# Copy proxy server
COPY proxy-server.js .

# Copy built frontend
COPY dist/ ./dist/

EXPOSE 8080

CMD ["node", "proxy-server.js"]
```

2. **Create proxy server** (`proxy-server.js`):

```javascript
import express from 'express';
import { GoogleAuth } from 'google-auth-library';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();
const auth = new GoogleAuth();

// Serve static files
app.use(express.static('dist'));

// Proxy /api requests with identity token
app.use('/api', async (req, res, next) => {
  try {
    // Get identity token for backend service
    const client = await auth.getIdTokenClient(process.env.BACKEND_URL);
    const token = await client.idTokenProvider.fetchIdToken(process.env.BACKEND_URL);
    
    // Add Authorization header
    req.headers.authorization = `Bearer ${token}`;
    next();
  } catch (error) {
    console.error('Token fetch error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

app.use('/api', createProxyMiddleware({
  target: process.env.BACKEND_URL,
  changeOrigin: true,
}));

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile('dist/index.html', { root: '.' });
});

app.listen(8080);
```

3. **Update deployment**:
- Frontend service account needs `roles/run.invoker` on backend
- Backend does NOT allow `allUsers`

#### Downsides ⚠️
- ❌ More complex code
- ❌ Token fetching adds latency
- ❌ Need to handle token expiration/refresh
- ❌ More moving parts to maintain
- ❌ Not using standard nginx (less battle-tested)

### ⚠️ Option 3: Token Injection in Nginx (Not Recommended)

Attempt to fetch tokens in nginx config or startup script.

#### Why Not Recommended ❌
- Tokens expire every hour - need refresh mechanism
- Nginx doesn't have native Google Auth support
- Would need complex shell scripts in entrypoint
- High maintenance overhead
- Potential race conditions on token refresh

## Recommended Approach

**Use Option 1** (Allow allUsers) because:

1. ✅ **Simple**: Standard nginx proxy, no custom code
2. ✅ **Fast**: No token fetching overhead
3. ✅ **Secure**: Multiple application-level security layers
4. ✅ **Maintainable**: Less moving parts
5. ✅ **Standard**: Well-documented nginx patterns
6. ✅ **Scalable**: No token refresh coordination needed

## Testing

Run the test script to verify your setup:

```bash
./test-frontend-backend-connection.sh
```

This will:
1. ✅ Check if frontend is accessible
2. ✅ Check if backend is directly accessible
3. ✅ Check if backend is accessible through nginx proxy
4. ✅ Check backend IAM policy (allUsers or not)
5. ✅ Provide recommendations based on results

## Current Backend Security

Your backend is **already secure** even with `allUsers`:

```javascript
// CORS - Only frontend can call
const corsOptions = {
  origin: function (origin, callback) {
    if (process.env.FRONTEND_URL) {
      if (origin === process.env.FRONTEND_URL) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    }
    // ... development fallbacks
  }
};

// Rate Limiting - Prevents abuse
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50, // 50 requests per 15 minutes
});

// API Key Validation - Validates Datadog credentials
// Request Validation - Schema validation with Zod
```

## Decision Matrix

| Criteria | Option 1: allUsers | Option 2: Token Proxy | Option 3: Token in Nginx |
|----------|-------------------|----------------------|--------------------------|
| Complexity | ✅ Low | ⚠️ High | ❌ Very High |
| Performance | ✅ Fast | ⚠️ Slower | ⚠️ Medium |
| Security | ✅ App-level | ✅ Cloud Run + App | ✅ Cloud Run + App |
| Maintenance | ✅ Easy | ⚠️ Medium | ❌ Hard |
| Token Refresh | ✅ N/A | ⚠️ Required | ❌ Required |
| **Recommended** | ✅ **YES** | ⚠️ If required | ❌ No |

## Deployment Checklist

When using **Option 1** (Recommended):

- [ ] Deploy backend with allUsers:
  ```bash
  gcloud run services add-iam-policy-binding datadog-cspm-report-generator-api \
    --region=us-central1 --member='allUsers' --role='roles/run.invoker'
  ```

- [ ] Deploy frontend with allUsers:
  ```bash
  gcloud run services add-iam-policy-binding datadog-cspm-report-generator \
    --region=us-central1 --member='allUsers' --role='roles/run.invoker'
  ```

- [ ] Verify CORS configuration in backend:
  ```bash
  gcloud run services describe datadog-cspm-report-generator-api \
    --region=us-central1 --format='value(spec.template.spec.containers[0].env)'
  ```
  Should include: `FRONTEND_URL=https://datadog-cspm-report-generator-....run.app`

- [ ] Run test script:
  ```bash
  ./test-frontend-backend-connection.sh
  ```

- [ ] Verify in browser:
  1. Open frontend URL
  2. Open browser DevTools → Network tab
  3. Generate a report
  4. Check `/api/` requests - should get 200 OK

## Troubleshooting

### Problem: 403 Forbidden on `/api/` requests

**Cause**: Backend doesn't allow allUsers and nginx has no auth token

**Solution**:
```bash
gcloud run services add-iam-policy-binding datadog-cspm-report-generator-api \
  --region=us-central1 --member='allUsers' --role='roles/run.invoker'
```

### Problem: CORS errors in browser console

**Cause**: Backend FRONTEND_URL doesn't match actual frontend URL

**Solution**: Update backend environment variable:
```bash
gcloud run services update datadog-cspm-report-generator-api \
  --region=us-central1 \
  --set-env-vars="FRONTEND_URL=https://your-actual-frontend-url.run.app"
```

### Problem: Rate limit errors

**Cause**: Too many requests from same IP

**Solution**: Wait 15 minutes or increase rate limits in `server/index.js`

## References

- [Cloud Run Authentication](https://cloud.google.com/run/docs/authenticating/service-to-service)
- [Cloud Run IAM](https://cloud.google.com/run/docs/securing/managing-access)
- [Nginx Proxy Configuration](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)
- [CORS Best Practices](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)

## Related Files

- `nginx.conf` - Nginx proxy configuration
- `Dockerfile.frontend` - Frontend container build
- `server/index.js` - Backend with security middleware
- `deploy-cloud-run.sh` - Deployment script
- `test-frontend-backend-connection.sh` - Connection test script


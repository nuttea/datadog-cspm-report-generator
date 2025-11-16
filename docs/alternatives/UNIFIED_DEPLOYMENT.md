# Unified Deployment Guide - Single Container Architecture

## Overview

This guide explains how to deploy the **entire application (frontend + backend) as a single Cloud Run service**. This approach is **simpler, cheaper, and eliminates authentication issues** between services.

## 🎯 Why Unified Deployment?

### Benefits ✅

| Benefit | Description |
|---------|-------------|
| **No Auth Issues** | Frontend and backend in same service = no service-to-service auth needed |
| **Simpler Architecture** | One service instead of two |
| **Lower Costs** | Single Cloud Run service = ~50% cost reduction |
| **No CORS Issues** | Same origin for frontend and backend |
| **Single URL** | Users access one domain for everything |
| **Easier Deployment** | One build, one deploy, one service to monitor |
| **Faster Response** | No network hop between frontend proxy and backend |

### Comparison with Separate Services

| Aspect | Unified (Single Service) | Separate (Two Services) |
|--------|-------------------------|-------------------------|
| **Services** | 1 Cloud Run service | 2 Cloud Run services |
| **Authentication** | ✅ Not needed | ⚠️ Complex (requires allUsers or tokens) |
| **CORS** | ✅ Not needed (same origin) | ⚠️ Required, complex origin validation |
| **Deployment** | ✅ One command | ⚠️ Two deployments to coordinate |
| **Cost** | ✅ ~$5-10/month | ⚠️ ~$10-20/month |
| **Latency** | ✅ Direct (no proxy) | ⚠️ +50-100ms (proxy overhead) |
| **Complexity** | ✅ Low | ⚠️ Medium-High |
| **Monitoring** | ✅ Single service logs | ⚠️ Two services to monitor |

## 🏗️ Architecture

### Unified Architecture (Recommended)

```
┌─────────────────────────────────────────────────────┐
│                  Internet (HTTPS)                   │
└────────────────────────┬────────────────────────────┘
                         │
                         ▼
         ┌───────────────────────────────┐
         │  Google Cloud Load Balancer   │
         │  (Optional, for custom domain)│
         └────────────┬──────────────────┘
                      │
                      ▼
    ┌─────────────────────────────────────────┐
    │    Cloud Run Service (Unified)          │
    │    datadog-cspm-report-generator        │
    │                                         │
    │  ┌───────────────────────────────────┐ │
    │  │  Node.js Express Server           │ │
    │  │                                   │ │
    │  │  ┌─────────────────────────────┐ │ │
    │  │  │ Static File Serving         │ │ │
    │  │  │ (Frontend - React SPA)      │ │ │
    │  │  │ Serves /dist files          │ │ │
    │  │  └─────────────────────────────┘ │ │
    │  │                                   │ │
    │  │  ┌─────────────────────────────┐ │ │
    │  │  │ API Endpoints               │ │ │
    │  │  │ - POST /api/findings        │ │ │
    │  │  │ - POST /api/findings/count  │ │ │
    │  │  │ - POST /api/test-keys       │ │ │
    │  │  │ - GET  /health              │ │ │
    │  │  └─────────────────────────────┘ │ │
    │  │                                   │ │
    │  │  Security:                        │ │
    │  │  ✅ Rate limiting                 │ │
    │  │  ✅ Request validation            │ │
    │  │  ✅ API key validation            │ │
    │  │  ✅ Helmet security headers       │ │
    │  └───────────────────────────────────┘ │
    └─────────────────┬───────────────────────┘
                      │
                      │ API Calls (with keys)
                      ▼
          ┌─────────────────────┐
          │  Datadog API        │
          │  - CSPM endpoints   │
          └─────────────────────┘
```

### Previous Architecture (Separate Services)

```
┌──────────────────────────────────────────┐
│          Internet (HTTPS)                │
└────────────┬─────────────────────────────┘
             │
    ┌────────┴────────┐
    │                 │
    ▼                 ▼
┌─────────┐    ┌────────────┐
│Frontend │    │  Backend   │
│(nginx)  │───>│  (Node.js) │
│         │    │            │
│Proxy /api│   │API endpoints│
└─────────┘    └────────────┘
     │              │
     └──────┬───────┘
            │
            ▼
     ┌─────────────┐
     │ Datadog API │
     └─────────────┘

Issues:
❌ Need service-to-service auth OR allUsers
❌ CORS configuration required
❌ Two services to deploy and monitor
❌ Proxy adds latency
```

## 🚀 Quick Start

### 1. Prerequisites

- Google Cloud SDK installed
- Docker installed (optional, for local testing)
- Node.js 20+ installed
- Project with billing enabled

### 2. Set Environment Variables

Create a `.env` file or export variables:

```bash
export GCP_PROJECT_ID="your-project-id"
export GCP_REGION="us-central1"
export DD_API_KEY="your-datadog-api-key"
export DD_APP_KEY="your-datadog-app-key"
export GEMINI_API_KEY="your-gemini-api-key"
```

### 3. Deploy

```bash
./deploy-cloud-run-unified.sh
```

That's it! 🎉

### 4. Access Your Application

The deployment script will output your service URL:

```
https://datadog-cspm-report-generator-XXXXXX.us-central1.run.app
```

## 📝 File Structure

### New Files for Unified Deployment

```
project/
├── Dockerfile.unified                # Multi-stage build: frontend + backend
├── server/
│   └── index-unified.js             # Unified server (API + static files)
├── deploy-cloud-run-unified.sh      # Unified deployment script
└── UNIFIED_DEPLOYMENT_GUIDE.md      # This file
```

### How It Works

1. **Dockerfile.unified**:
   - Stage 1: Build frontend (npm run build → `dist/`)
   - Stage 2: Copy built frontend + backend server
   - Expose port 8080
   - Start Node.js server

2. **server/index-unified.js**:
   - Express server that serves both:
     - Static files from `dist/` directory
     - API endpoints at `/api/*`
   - SPA routing support (all routes → index.html)
   - Security middleware (rate limiting, validation, etc.)

3. **deploy-cloud-run-unified.sh**:
   - Create/update secrets in Secret Manager
   - Build Docker image with Cloud Build
   - Deploy to Cloud Run
   - Set environment variables and secrets
   - Output service URL

## 🔧 Local Development

### Option 1: Use Unified Server Locally

```bash
# Build frontend
npm run build

# Start unified server
node server/index-unified.js
```

Visit: `http://localhost:3002`

### Option 2: Keep Separate Dev Servers (Recommended for development)

```bash
# Terminal 1: Frontend dev server (hot reload)
npm run dev

# Terminal 2: Backend server
node server/index.js
```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:3002`

**Note**: Use unified approach for **production**, separate servers for **development** (for hot reload).

## 🔒 Security

The unified approach maintains all security features:

### Application-Level Security ✅

1. **Rate Limiting**
   - General: 100 requests/15min per IP
   - API: 50 requests/15min per IP

2. **Request Validation**
   - Schema validation with Zod
   - Input sanitization
   - Body size limits (1MB)

3. **Security Headers**
   - Helmet middleware
   - Content Security Policy
   - X-Frame-Options, X-Content-Type-Options, etc.

4. **API Key Protection**
   - Keys stored in Google Secret Manager
   - Validated on every request
   - Never exposed to client

5. **HTTPS**
   - Enforced by Cloud Run
   - TLS 1.2+ only

6. **Static File Caching**
   - Long-term caching for assets (1 year)
   - No caching for index.html
   - ETag support

## 📊 Cost Comparison

### Unified Deployment (Single Service)

```
Service: datadog-cspm-report-generator
- Memory: 1Gi
- CPU: 1
- Min instances: 0
- Max instances: 10

Estimated monthly cost (low traffic): $5-10
Estimated monthly cost (medium traffic): $15-25
```

### Separate Deployment (Two Services)

```
Service 1: datadog-cspm-report-generator (frontend)
- Memory: 256Mi
- CPU: 1
- Min instances: 0

Service 2: datadog-cspm-report-generator-api (backend)
- Memory: 512Mi
- CPU: 1
- Min instances: 0

Estimated monthly cost (low traffic): $10-20
Estimated monthly cost (medium traffic): $25-40
```

**Savings with unified approach**: ~40-50% 💰

## 🧪 Testing

### Test Health Endpoint

```bash
SERVICE_URL="https://your-service-url.run.app"
curl $SERVICE_URL/health
# Expected: OK
```

### Test API Endpoint

```bash
curl -X POST $SERVICE_URL/api/test-keys \
  -H "Content-Type: application/json" \
  -d '{
    "apiKey": "your-api-key",
    "appKey": "your-app-key",
    "region": "US1"
  }'
```

### Test Frontend

```bash
# Visit in browser
open $SERVICE_URL

# Or check response
curl -I $SERVICE_URL
# Expected: 200 OK
```

### Load Testing

```bash
# Using Apache Bench
ab -n 1000 -c 10 $SERVICE_URL/health

# Using wrk
wrk -t4 -c100 -d30s $SERVICE_URL/health
```

## 🔄 Migration from Separate Services

If you're currently using separate services, here's how to migrate:

### Step 1: Backup Current Deployment

```bash
# Get current service configs
gcloud run services describe datadog-cspm-report-generator --region=us-central1 > frontend-backup.yaml
gcloud run services describe datadog-cspm-report-generator-api --region=us-central1 > backend-backup.yaml
```

### Step 2: Deploy Unified Service

```bash
./deploy-cloud-run-unified.sh
```

### Step 3: Test Unified Service

```bash
# Test thoroughly!
SERVICE_URL="https://datadog-cspm-report-generator-XXXXXX.us-central1.run.app"
curl $SERVICE_URL/health
# Test all functionality in browser
```

### Step 4: Update DNS (if using custom domain)

Update your DNS records to point to the new unified service.

### Step 5: Delete Old Services (once verified)

```bash
# ONLY after verifying unified service works!
gcloud run services delete datadog-cspm-report-generator-api --region=us-central1
# Note: Keep the main service name, just delete the -api one
```

## 🐛 Troubleshooting

### Issue: "Cannot GET /api/findings"

**Cause**: API endpoints are POST, not GET

**Solution**: Use POST requests with proper body

```bash
curl -X POST $SERVICE_URL/api/findings \
  -H "Content-Type: application/json" \
  -d '{"apiKey":"...","appKey":"...","region":"US1"}'
```

### Issue: "404 Not Found" on SPA routes

**Cause**: Server not configured for SPA routing

**Solution**: Verify `server/index-unified.js` has the fallback route:

```javascript
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});
```

### Issue: Static files not loading

**Cause**: Build output not in correct location

**Solution**: Verify `dist/` directory exists and contains built files:

```bash
ls -la dist/
# Should show: index.html, assets/, etc.
```

### Issue: API keys not working

**Cause**: Secrets not properly mounted

**Solution**: Check Cloud Run environment:

```bash
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='value(spec.template.spec.containers[0].env)'
```

## 📚 Additional Resources

- [Cloud Run Documentation](https://cloud.google.com/run/docs)
- [Express.js Static Files](https://expressjs.com/en/starter/static-files.html)
- [Docker Multi-stage Builds](https://docs.docker.com/build/building/multi-stage/)
- [Secret Manager](https://cloud.google.com/secret-manager/docs)

## ❓ FAQ

### Q: Should I use unified or separate services?

**A: Unified is recommended for most use cases.**

Use unified when:
- ✅ You want simpler architecture
- ✅ You want lower costs
- ✅ You don't need independent scaling
- ✅ Frontend and backend are tightly coupled

Use separate when:
- ⚠️ Need to scale frontend and backend independently
- ⚠️ Different teams manage frontend and backend
- ⚠️ Microservices architecture requirement

### Q: Can I still use separate services for development?

**A: Yes! Recommended for hot reload.**

Development: `npm run dev` + `node server/index.js` (separate)  
Production: Unified deployment

### Q: What about static file caching?

**A: Yes, fully supported.**

- Static assets (JS, CSS, images): Cached for 1 year
- index.html: No caching (always fresh)
- ETag headers for efficient caching

### Q: Does this work with custom domains?

**A: Yes!**

Point your domain to the unified Cloud Run service. Same process as before, but simpler (one domain instead of two).

### Q: What about Datadog APM?

**A: Yes, fully supported.**

The unified server includes Datadog APM tracing and log correlation, same as before.

## 🎯 Summary

**Unified deployment is the recommended approach** for this application because:

1. ✅ **Simpler** - One service, one deployment, one URL
2. ✅ **Cheaper** - ~40-50% cost reduction
3. ✅ **No Auth Issues** - Same service = no service-to-service auth
4. ✅ **No CORS Issues** - Same origin
5. ✅ **Better Performance** - No proxy overhead
6. ✅ **Easier to Maintain** - Single service to monitor

**Next Steps**:
1. Review `Dockerfile.unified` and `server/index-unified.js`
2. Run `./deploy-cloud-run-unified.sh`
3. Test your deployment
4. Enjoy simplified architecture! 🎉

---

**Ready to deploy?** Run:

```bash
./deploy-cloud-run-unified.sh
```


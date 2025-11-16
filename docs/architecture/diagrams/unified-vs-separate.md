# Architecture Diagrams: Unified vs Separate Deployment

## Unified Deployment (Recommended) ✅

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                    Internet (HTTPS)                         │
│                                                             │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           │ User Request
                           │
                           ▼
            ┌──────────────────────────────┐
            │   Cloud Run Service          │
            │   (Single Container)         │
            │                              │
            │  ┌────────────────────────┐  │
            │  │  Node.js Express       │  │
            │  │                        │  │
            │  │  Port 8080             │  │
            │  │                        │  │
            │  │  ┌──────────────────┐  │  │
            │  │  │ Static Files     │  │  │
            │  │  │ (dist/)          │  │  │
            │  │  │ - index.html     │  │  │
            │  │  │ - JS bundles     │  │  │
            │  │  │ - CSS            │  │  │
            │  │  │ - Images         │  │  │
            │  │  └──────────────────┘  │  │
            │  │                        │  │
            │  │  ┌──────────────────┐  │  │
            │  │  │ API Routes       │  │  │
            │  │  │ /api/findings    │  │  │
            │  │  │ /api/test-keys   │  │  │
            │  │  │ /health          │  │  │
            │  │  └──────────────────┘  │  │
            │  │                        │  │
            │  │  ✅ Rate Limiting      │  │
            │  │  ✅ Validation         │  │
            │  │  ✅ Security Headers   │  │
            │  └────────────────────────┘  │
            │                              │
            │  Memory: 1Gi                 │
            │  CPU: 1                      │
            │  Cost: $5-25/month           │
            └──────────────┬───────────────┘
                           │
                           │ API Calls
                           │
                           ▼
                  ┌────────────────┐
                  │  Datadog API   │
                  └────────────────┘

Benefits:
✅ Single service to manage
✅ No CORS configuration needed
✅ No service-to-service auth
✅ 40-50% cost savings
✅ Faster deployment (5-7 min)
✅ Simpler monitoring
```

## Separate Deployment ⚠️

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                    Internet (HTTPS)                         │
│                                                             │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           │ User Request
                           │
                           ▼
            ┌──────────────────────────────┐
            │   Frontend Cloud Run         │
            │   (nginx Container)          │
            │                              │
            │  ┌────────────────────────┐  │
            │  │  nginx (Port 8080)     │  │
            │  │                        │  │
            │  │  Serves:               │  │
            │  │  - Static files        │  │
            │  │    (HTML, JS, CSS)     │  │
            │  │                        │  │
            │  │  Proxies:              │  │
            │  │  - /api/* → Backend    │  │
            │  │                        │  │
            │  │  ⚠️  No Auth Header     │  │
            │  └────────────────────────┘  │
            │                              │
            │  Memory: 256Mi               │
            │  CPU: 1                      │
            └──────────────┬───────────────┘
                           │
                           │ HTTP Proxy
                           │ (No Auth Token!)
                           │
                           ▼
            ┌──────────────────────────────┐
            │   Backend Cloud Run          │
            │   (Node.js Container)        │
            │                              │
            │  ┌────────────────────────┐  │
            │  │  Express (Port 8080)   │  │
            │  │                        │  │
            │  │  API Endpoints:        │  │
            │  │  - POST /api/findings  │  │
            │  │  - POST /api/test-keys │  │
            │  │  - GET  /health        │  │
            │  │                        │  │
            │  │  Security:             │  │
            │  │  ✅ CORS check         │  │
            │  │  ✅ Rate limiting      │  │
            │  │  ✅ Validation         │  │
            │  │  ✅ API keys           │  │
            │  └────────────────────────┘  │
            │                              │
            │  Memory: 512Mi               │
            │  CPU: 1                      │
            └──────────────┬───────────────┘
                           │
                           │ API Calls
                           │
                           ▼
                  ┌────────────────┐
                  │  Datadog API   │
                  └────────────────┘

Challenges:
⚠️  Two services to manage
⚠️  CORS configuration required
⚠️  Service-to-service auth needed OR allUsers
⚠️  Higher costs ($10-40/month)
⚠️  Slower deployment (10-15 min)
⚠️  Complex monitoring (2 services)
⚠️  Proxy adds latency (+50-100ms)
```

## Request Flow Comparison

### Unified: Direct Request Processing

```
User Browser
     │
     │ 1. GET /
     │ HTTPS Request
     ▼
┌─────────────────────┐
│  Express Server     │
│                     │
│  Route: GET /*      │
│  → serve static     │
│     index.html      │
└─────────┬───────────┘
          │
          │ 2. Response
          │ (Static HTML)
          ▼
     User Browser
     (loads JS)
          │
          │ 3. POST /api/findings
          │ HTTPS Request
          │ (same origin!)
          ▼
┌─────────────────────┐
│  Express Server     │
│                     │
│  Route: POST /api/* │
│  ✅ No CORS check   │
│  ✅ Rate limit      │
│  ✅ Validation      │
│  → fetch Datadog    │
└─────────┬───────────┘
          │
          ▼
    Datadog API
          │
          ▼
     Response to User

Total Time: ~2-5 seconds
Hops: 2 (User ↔ Cloud Run ↔ Datadog)
```

### Separate: Proxy Request Processing

```
User Browser
     │
     │ 1. GET /
     │ HTTPS Request
     ▼
┌─────────────────────┐
│  nginx (Frontend)   │
│                     │
│  → serve static     │
│     index.html      │
└─────────┬───────────┘
          │
          │ 2. Response
          │ (Static HTML)
          ▼
     User Browser
     (loads JS)
          │
          │ 3. POST /api/findings
          │ HTTPS Request
          ▼
┌─────────────────────┐
│  nginx (Frontend)   │
│                     │
│  location /api/     │
│  → proxy_pass       │
└─────────┬───────────┘
          │
          │ 4. HTTP Proxy
          │ (internal)
          │ +50-100ms
          ▼
┌─────────────────────┐
│  Express (Backend)  │
│                     │
│  ⚠️  CORS check     │
│  ✅ Rate limit      │
│  ✅ Validation      │
│  → fetch Datadog    │
└─────────┬───────────┘
          │
          ▼
    Datadog API
          │
          ▼
     Response to User

Total Time: ~2.1-5.1 seconds
Hops: 3 (User ↔ Frontend ↔ Backend ↔ Datadog)
Additional Latency: +50-100ms (proxy)
```

## Cost Breakdown

### Unified Deployment Costs

```
┌────────────────────────────────────────┐
│  Single Service                        │
│  datadog-cspm-report-generator         │
├────────────────────────────────────────┤
│  Resources:                            │
│  - Memory: 1Gi                         │
│  - CPU: 1                              │
│  - Min instances: 0                    │
│  - Max instances: 10                   │
├────────────────────────────────────────┤
│  Monthly Costs (estimated):            │
│                                        │
│  Low Traffic (1K requests):            │
│  └─ $5                                 │
│                                        │
│  Medium Traffic (10K requests):        │
│  └─ $15                                │
│                                        │
│  High Traffic (100K requests):         │
│  └─ $25                                │
└────────────────────────────────────────┘
```

### Separate Deployment Costs

```
┌────────────────────────────────────────┐
│  Frontend Service                      │
│  datadog-cspm-report-generator         │
├────────────────────────────────────────┤
│  Resources:                            │
│  - Memory: 256Mi                       │
│  - CPU: 1                              │
│  - Cost: ~$3-10/month                  │
└────────────────────────────────────────┘

┌────────────────────────────────────────┐
│  Backend Service                       │
│  datadog-cspm-report-generator-api     │
├────────────────────────────────────────┤
│  Resources:                            │
│  - Memory: 512Mi                       │
│  - CPU: 1                              │
│  - Cost: ~$7-30/month                  │
└────────────────────────────────────────┘

Total Monthly Costs (estimated):

Low Traffic (1K requests):
└─ $10 (frontend + backend)

Medium Traffic (10K requests):
└─ $25 (frontend + backend)

High Traffic (100K requests):
└─ $40 (frontend + backend)

Cost Difference: +$5-15 more expensive! 💸
```

## Deployment Time Comparison

### Unified Deployment Timeline

```
Start
  │
  ├─ 0:00 - Load environment variables
  ├─ 0:10 - Enable APIs
  ├─ 0:30 - Create/update secrets
  ├─ 1:00 - Build Docker image (Cloud Build)
  │         ├─ Build frontend (npm run build)
  │         └─ Combine with backend
  ├─ 4:00 - Push image to GCR
  ├─ 5:00 - Deploy to Cloud Run
  │         └─ Single service deployment
  └─ 5:30 - DONE! ✅

Total Time: ~5-7 minutes ⚡
```

### Separate Deployment Timeline

```
Start
  │
  ├─ 0:00 - Load environment variables
  ├─ 0:10 - Enable APIs
  ├─ 0:30 - Create/update secrets
  │
  ├─ 1:00 - Build Backend Docker image
  ├─ 3:00 - Push backend to GCR
  ├─ 4:00 - Deploy backend service
  │         └─ Wait for deployment
  │
  ├─ 6:00 - Build Frontend Docker image
  ├─ 8:00 - Push frontend to GCR
  ├─ 9:00 - Deploy frontend service
  │         └─ Wait for deployment
  │
  ├─ 10:00 - Configure IAM (allUsers)
  │          ├─ Backend service
  │          └─ Frontend service
  │
  └─ 12:00 - DONE! ✅

Total Time: ~10-15 minutes 🐢
```

## Security Comparison

### Both Architectures Have Same Security! ✅

```
┌─────────────────────────────────────────────────────────┐
│              Security Layers (Identical)                │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Layer 1: HTTPS/TLS Encryption                         │
│  └─ All traffic encrypted                              │
│                                                         │
│  Layer 2: Rate Limiting                                │
│  ├─ General: 100 req/15min per IP                      │
│  └─ API: 50 req/15min per IP                           │
│                                                         │
│  Layer 3: Request Validation                           │
│  ├─ Zod schema validation                              │
│  ├─ Input sanitization                                 │
│  └─ Body size limits (1MB)                             │
│                                                         │
│  Layer 4: Security Headers                             │
│  ├─ Helmet middleware                                  │
│  ├─ CSP                                                │
│  ├─ X-Frame-Options                                    │
│  └─ X-Content-Type-Options                             │
│                                                         │
│  Layer 5: API Key Protection                           │
│  ├─ Keys in Secret Manager                             │
│  ├─ Validation on every request                        │
│  └─ Never exposed to client                            │
│                                                         │
│  Layer 6: Datadog API Validation                       │
│  └─ Final validation by Datadog                        │
│                                                         │
└─────────────────────────────────────────────────────────┘

Additional for Separate:
  Layer 7: CORS Protection
  └─ Origin validation (required because different service)

Additional for Unified:
  (None needed - same origin!)
```

## Decision Tree

```
                    Start Here
                        │
                        ▼
        ┌───────────────────────────────┐
        │ Do you need independent       │
        │ scaling of frontend/backend?  │
        └────────┬──────────────────┬───┘
                 │                  │
                No                 Yes
                 │                  │
                 ▼                  ▼
        ┌──────────────────┐   ┌─────────────────┐
        │ Do you have      │   │  Use SEPARATE   │
        │ separate teams?  │   │  Deployment ⚠️   │
        └────┬────────┬────┘   └─────────────────┘
             │        │
            No       Yes
             │        │
             ▼        ▼
    ┌──────────────┐  ┌──────────────────┐
    │ Use UNIFIED  │  │  Use SEPARATE    │
    │ Deployment ✅ │  │  Deployment ⚠️    │
    └──────────────┘  └──────────────────┘
```

## Summary Table

| Aspect | Unified ✅ | Separate ⚠️ |
|--------|-----------|------------|
| **Services** | 1 | 2 |
| **Complexity** | Low | Medium |
| **Deployment Time** | 5-7 min | 10-15 min |
| **Cost** | $5-25/month | $10-40/month |
| **Auth Setup** | None needed | allUsers OR tokens |
| **CORS Setup** | None needed | Required |
| **Latency** | Direct | +50-100ms |
| **Monitoring** | 1 service | 2 services |
| **Maintenance** | Easy | Medium |
| **Scaling** | Together | Independent |

## Recommendation

**For this application: Use Unified Deployment** ✅

Why? Because:
1. ✅ Frontend and backend are tightly coupled
2. ✅ Similar traffic patterns
3. ✅ Lower costs (40-50% savings)
4. ✅ Simpler to manage
5. ✅ No auth complexity

Deploy now:
```bash
./deploy-cloud-run-unified.sh
```



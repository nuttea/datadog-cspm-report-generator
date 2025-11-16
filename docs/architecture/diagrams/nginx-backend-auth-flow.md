# Nginx to Backend Authentication Flow Diagrams

## Current Situation: Backend Requires Authentication (No allUsers)

### ❌ Problem: Nginx Cannot Authenticate

```
┌──────────┐
│   User   │
│ Browser  │
└────┬─────┘
     │
     │ 1. HTTPS Request
     │ GET /api/findings
     │
     ▼
┌──────────────────────────┐
│  Frontend Cloud Run      │
│  (nginx on port 8080)    │
│                          │
│  nginx.conf:             │
│  location /api/ {        │
│    proxy_pass            │
│      ${BACKEND_URL}/api/ │
│    # NO Authorization    │
│    # header sent!        │
│  }                       │
└────────┬─────────────────┘
         │
         │ 2. HTTP Request (No Auth Token)
         │ GET https://backend-xyz.run.app/api/findings
         │ Headers:
         │   Host: ...
         │   X-Real-IP: ...
         │   ❌ NO Authorization header
         │
         ▼
    ┌────────────────────────────────┐
    │  Backend Cloud Run             │
    │  (Node.js on port 8080)        │
    │                                │
    │  IAM Policy:                   │
    │  - ❌ NO allUsers              │
    │  - Requires authentication     │
    │                                │
    │  Cloud Run checks:             │
    │  - Authorization header?       │
    │    ❌ Missing!                 │
    │  - Identity token valid?       │
    │    ❌ No token!                │
    └────────┬───────────────────────┘
             │
             │ 3. Response
             │ HTTP 403 Forbidden
             │ {
             │   "error": "Unauthorized"
             │ }
             ▼
        ┌──────────┐
        │  nginx   │
        │ (proxy)  │
        └────┬─────┘
             │
             │ 4. Forward error to user
             │ HTTP 403 Forbidden
             ▼
        ┌──────────┐
        │   User   │
        │  ❌ Error │
        └──────────┘
```

## Solution 1: Allow allUsers on Backend (Recommended)

### ✅ Solution: Use Application-Level Security

```
┌──────────┐
│   User   │
│ Browser  │
└────┬─────┘
     │
     │ 1. HTTPS Request
     │ GET /api/findings
     │ Origin: https://frontend-xyz.run.app
     │
     ▼
┌──────────────────────────┐
│  Frontend Cloud Run      │
│  ✅ IAM: allUsers        │
│                          │
│  nginx.conf:             │
│  location /api/ {        │
│    proxy_pass            │
│      ${BACKEND_URL}/api/ │
│  }                       │
└────────┬─────────────────┘
         │
         │ 2. HTTP Request (No Auth Token Needed)
         │ GET https://backend-xyz.run.app/api/findings
         │ Headers:
         │   Origin: https://frontend-xyz.run.app
         │   Host: backend-xyz.run.app
         │
         ▼
    ┌────────────────────────────────────────┐
    │  Backend Cloud Run                     │
    │  ✅ IAM: allUsers                      │
    │                                        │
    │  Cloud Run checks:                     │
    │  ✅ allUsers → Allow request           │
    │                                        │
    │  Application-level security:           │
    │  ┌──────────────────────────────────┐ │
    │  │ 1. CORS Middleware               │ │
    │  │    Check Origin header           │ │
    │  │    ✅ Matches FRONTEND_URL       │ │
    │  ├──────────────────────────────────┤ │
    │  │ 2. Rate Limiter                  │ │
    │  │    Check IP request count        │ │
    │  │    ✅ < 50 requests/15min        │ │
    │  ├──────────────────────────────────┤ │
    │  │ 3. Request Validation            │ │
    │  │    Validate request body         │ │
    │  │    ✅ Valid schema               │ │
    │  ├──────────────────────────────────┤ │
    │  │ 4. API Key Validation            │ │
    │  │    Check DD_API_KEY in request   │ │
    │  │    ✅ Valid Datadog credentials  │ │
    │  └──────────────────────────────────┘ │
    │                                        │
    │  ✅ All checks passed                  │
    │  Process request → Fetch from Datadog  │
    └────────┬───────────────────────────────┘
             │
             │ 3. Response
             │ HTTP 200 OK
             │ {
             │   "findings": [...]
             │ }
             ▼
        ┌──────────┐
        │  nginx   │
        │ (proxy)  │
        └────┬─────┘
             │
             │ 4. Forward response to user
             │ HTTP 200 OK
             │ { "findings": [...] }
             ▼
        ┌──────────┐
        │   User   │
        │  ✅ Data  │
        └──────────┘
```

### Security Layers with allUsers

```
┌────────────────────────────────────────────────────────────┐
│                    Security Layers                         │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Layer 1: HTTPS Transport Encryption                      │
│  ✅ All traffic encrypted in transit                      │
│                                                            │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Layer 2: Cloud Run IAM (allUsers)                        │
│  ✅ Anyone can invoke the service                         │
│  ⚠️  But must pass application security below             │
│                                                            │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Layer 3: CORS Policy                                     │
│  ✅ Only frontend URL can make requests                   │
│  ❌ Direct browser access blocked (wrong origin)          │
│  ❌ curl/Postman blocked (no origin or wrong origin)      │
│                                                            │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Layer 4: Rate Limiting                                   │
│  ✅ Max 50 requests per 15 minutes per IP                 │
│  ❌ DDoS attacks mitigated                                │
│  ❌ Brute force attempts blocked                          │
│                                                            │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Layer 5: Request Validation                              │
│  ✅ Schema validation with Zod                            │
│  ❌ Malformed requests rejected                           │
│  ❌ SQL injection attempts blocked                        │
│  ❌ XSS attempts blocked                                  │
│                                                            │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Layer 6: API Key Validation                              │
│  ✅ Validates Datadog API keys from request               │
│  ✅ Keys stored in Google Secret Manager                  │
│  ❌ Invalid keys rejected                                 │
│                                                            │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Layer 7: Datadog API                                     │
│  ✅ Final validation by Datadog                           │
│  ✅ Rate limits enforced by Datadog                       │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

## Solution 2: Identity Token Proxy (Complex)

### ⚠️ Alternative: Custom Authentication Proxy

```
┌──────────┐
│   User   │
│ Browser  │
└────┬─────┘
     │
     │ 1. HTTPS Request
     │ GET /api/findings
     │
     ▼
┌───────────────────────────────────┐
│  Frontend Cloud Run               │
│  (Node.js proxy + static files)   │
│  ✅ IAM: allUsers                 │
│                                   │
│  Proxy Logic:                     │
│  1. Request comes in              │
│  2. Fetch Cloud Run identity      │
│     token for backend service     │
│     using GoogleAuth library      │
│  3. Add Authorization header      │
│  4. Proxy request to backend      │
│                                   │
│  const auth = new GoogleAuth();   │
│  const client = await             │
│    auth.getIdTokenClient(         │
│      BACKEND_URL);                │
│  const token = await              │
│    client.idTokenProvider         │
│      .fetchIdToken(BACKEND_URL);  │
│  req.headers.authorization =      │
│    `Bearer ${token}`;             │
└────────┬──────────────────────────┘
         │
         │ 2. HTTP Request WITH Auth Token
         │ GET https://backend-xyz.run.app/api/findings
         │ Headers:
         │   Authorization: Bearer eyJhbGc...
         │   ✅ Valid identity token
         │
         ▼
    ┌────────────────────────────────┐
    │  Backend Cloud Run             │
    │  ❌ IAM: NO allUsers           │
    │  ✅ Requires authentication    │
    │                                │
    │  Cloud Run checks:             │
    │  ✅ Authorization header present│
    │  ✅ Identity token valid       │
    │  ✅ Token signed by Google     │
    │  ✅ Audience matches service   │
    │                                │
    │  Application security:         │
    │  ✅ CORS, Rate Limit, etc.     │
    └────────┬───────────────────────┘
             │
             │ 3. Response
             │ HTTP 200 OK
             ▼
        ┌──────────┐
        │  Proxy   │
        │ (forward)│
        └────┬─────┘
             │
             │ 4. Forward response
             ▼
        ┌──────────┐
        │   User   │
        │  ✅ Data  │
        └──────────┘

Complexity Trade-offs:
├─ ❌ Custom Node.js proxy code
├─ ❌ Token fetching on every request (latency)
├─ ❌ Token expiration handling
├─ ❌ More dependencies (google-auth-library)
├─ ❌ More moving parts to maintain
└─ ❌ Debugging is harder
```

## Comparison: Security Models

### Model A: allUsers + App Security (Recommended)

```
Request Flow:
User → Frontend (nginx) → Backend (allUsers) → App Security Layers → Data

Security:     ⭐⭐⭐⭐⭐ (Multiple layers)
Complexity:   ⭐ (Simple)
Performance:  ⭐⭐⭐⭐⭐ (Fast, no token fetching)
Maintenance:  ⭐⭐⭐⭐⭐ (Easy, standard nginx)
Scalability:  ⭐⭐⭐⭐⭐ (No token coordination)

Best for: Most applications with proper app-level security
```

### Model B: No allUsers + Identity Token (Complex)

```
Request Flow:
User → Frontend (proxy) → Fetch Token → Backend (auth only) → App Security → Data

Security:     ⭐⭐⭐⭐⭐ (Cloud Run + App layers)
Complexity:   ⭐⭐⭐⭐ (Complex)
Performance:  ⭐⭐⭐ (Token fetching overhead)
Maintenance:  ⭐⭐ (Custom code, token handling)
Scalability:  ⭐⭐⭐ (Token refresh coordination)

Best for: Compliance requirements mandating service-to-service auth
```

## Testing Your Configuration

### Test 1: Direct Backend Access

```bash
# If backend allows allUsers:
curl https://backend-xyz.run.app/api/health
# Expected: 200 OK

# If backend does NOT allow allUsers:
curl https://backend-xyz.run.app/api/health
# Expected: 403 Forbidden
```

### Test 2: Through Frontend Nginx Proxy

```bash
# Should work if backend allows allUsers:
curl https://frontend-xyz.run.app/api/health
# Expected: 200 OK

# Will fail if backend does NOT allow allUsers:
curl https://frontend-xyz.run.app/api/health
# Expected: 502 Bad Gateway or 403 Forbidden
```

### Test 3: CORS Protection

```bash
# From browser console on frontend:
fetch('/api/health').then(r => r.text()).then(console.log)
# Expected: "OK" (same origin, allowed)

# From different site (e.g., developer tools on google.com):
fetch('https://frontend-xyz.run.app/api/health')
# Expected: CORS error (different origin, blocked)
```

## Recommended Architecture

```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│                     Internet (HTTPS)                    │
│                                                         │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
         ┌───────────────────────────────┐
         │  Google Cloud Load Balancer   │
         │  (Optional, for custom domain)│
         └────────────┬──────────────────┘
                      │
            ┌─────────┴─────────┐
            │                   │
            ▼                   ▼
┌──────────────────┐  ┌──────────────────┐
│  Frontend        │  │  Backend         │
│  Cloud Run       │  │  Cloud Run       │
│  ✅ allUsers     │  │  ✅ allUsers     │
│                  │  │                  │
│  nginx:          │  │  Node.js + Express│
│  - Serve static  │  │  - CORS check    │
│  - Proxy /api    │  │  - Rate limit    │
│                  │  │  - Validation    │
└──────────┬───────┘  │  - API keys      │
           │          └────────┬─────────┘
           │                   │
           └─────────┬─────────┘
                     │
                     │ API Calls
                     │ (with validated keys)
                     ▼
          ┌─────────────────────┐
          │  Datadog API        │
          │  - CSPM endpoints   │
          │  - Requires API keys│
          └─────────────────────┘

Security provided by:
✅ HTTPS everywhere
✅ CORS origin validation
✅ Rate limiting
✅ Request validation
✅ API key validation
✅ Datadog API enforcement
```

## Conclusion

**Recommended**: Use **Solution 1** (allUsers + Application Security)
- ✅ Simple nginx proxy
- ✅ Fast (no token overhead)
- ✅ Secure (6+ security layers)
- ✅ Easy to maintain
- ✅ Standard architecture

**Only use Solution 2** if:
- Compliance requires Cloud Run service-to-service authentication
- You have strict zero-trust network requirements
- You can accept increased complexity and latency



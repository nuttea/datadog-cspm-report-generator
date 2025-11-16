# Alternative Deployment Options

The primary deployment uses a **hybrid/sidecar architecture** with nginx as the main container and backend + Datadog as sidecars. However, alternative architectures are available for different use cases.

## 🏗️ Available Options

### 1. Hybrid/Sidecar (Primary - Recommended) ⭐

**Location**: Root directory (default)

**Architecture**:
```
Cloud Run Service (1 service)
├─ nginx (main, port 8080)
├─ backend (sidecar, port 3002)
└─ datadog (sidecar)
```

**Pros:**
- ✅ Single service (no auth complexity)
- ✅ nginx benefits (caching, compression)
- ✅ Container separation
- ✅ Simple CORS (same origin)
- ✅ Cost effective

**Files**:
- `Dockerfile` - Multi-stage build
- `cloudbuild.yaml` - Build config
- `deploy-cloud-run.sh` - Deploy script
- `nginx.conf` - nginx config

**Deploy**:
```bash
./deploy-cloud-run.sh
```

---

### 2. Unified (Single Container)

**Location**: `alternatives/unified/`

**Architecture**:
```
Cloud Run Service (1 service)
└─ Node.js (Express serves frontend + API)
```

**Pros:**
- ✅ Simplest deployment
- ✅ Smallest container
- ✅ No proxy complexity
- ✅ Single port

**Cons:**
- ❌ No nginx benefits
- ❌ Node serves static files
- ❌ Less separation of concerns

**Files**:
- `Dockerfile` - Single stage
- `cloudbuild.yaml` - Build config
- `deploy.sh` - Deploy script
- `index-unified.js` - Backend serves frontend

**Deploy**:
```bash
cd alternatives/unified
./deploy.sh
```

---

### 3. Separate Services

**Location**: `alternatives/separate/`

**Architecture**:
```
Frontend Service (nginx)
  └─ Proxies to Backend Service

Backend Service (Node.js)
  └─ Authenticated API
```

**Pros:**
- ✅ Complete separation
- ✅ Independent scaling
- ✅ nginx benefits

**Cons:**
- ❌ Two services (2x cost)
- ❌ Auth complexity (service-to-service)
- ❌ CORS configuration required

**Files**:
- `Dockerfile.frontend` - nginx image
- `deploy.sh` - Deploy both services

**Deploy**:
```bash
cd alternatives/separate
./deploy.sh
```

---

## 📊 Comparison Matrix

| Feature | Hybrid (Primary) | Unified | Separate |
|---------|-----------------|---------|----------|
| **Services** | 1 | 1 | 2 |
| **Cost** | $ | $ | $$ |
| **Complexity** | Medium | Low | High |
| **nginx Benefits** | ✅ Yes | ❌ No | ✅ Yes |
| **Container Separation** | ✅ Yes | ❌ No | ✅ Yes |
| **CORS Issues** | ❌ No | ❌ No | ⚠️ Maybe |
| **Auth Complexity** | ❌ No | ❌ No | ✅ Yes |
| **Observability** | ⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ |
| **Best For** | Production | Simple apps | Microservices |

---

## 🎯 Decision Guide

### Choose **Hybrid/Sidecar** (Primary) if:
- ✅ You want production-ready deployment
- ✅ You need nginx benefits
- ✅ You want container separation
- ✅ You need good observability
- ✅ You want to minimize auth complexity

**→ This is the recommended option for most use cases**

### Choose **Unified** if:
- ✅ You want the simplest deployment
- ✅ You have a small app
- ✅ You don't need nginx features
- ✅ You want minimal container size
- ✅ You're prototyping/testing

### Choose **Separate Services** if:
- ✅ You need complete service isolation
- ✅ You want independent scaling
- ✅ You're building microservices
- ✅ Cost is not a concern
- ✅ You need service-level security boundaries

---

## 🔄 Switching Between Options

### From Hybrid to Unified

```bash
cd /path/to/project

# Delete current deployment
gcloud run services delete datadog-cspm-report-generator --region=us-central1

# Deploy unified
cd alternatives/unified
./deploy.sh
```

### From Unified to Hybrid

```bash
# Delete unified deployment
gcloud run services delete datadog-cspm-report-generator --region=us-central1

# Return to root and deploy hybrid
cd /path/to/project
./deploy-cloud-run.sh
```

### From Hybrid to Separate

```bash
# Delete hybrid deployment
gcloud run services delete datadog-cspm-report-generator --region=us-central1

# Deploy separate services
cd alternatives/separate
./deploy.sh
```

---

## 📚 Documentation

- **[Architecture Comparison](../docs/alternatives/ARCHITECTURE_COMPARISON.md)** - Detailed comparison
- **[All Deployment Options](../docs/alternatives/ALL_OPTIONS.md)** - Complete guide
- **[Unified Deployment](../docs/alternatives/UNIFIED_DEPLOYMENT.md)** - Unified specific docs

---

## 🧪 Testing Different Options

You can test different architectures locally:

### Test Hybrid (Primary)
```bash
./test-local.sh
# Access: http://localhost:8080
```

### Test Unified
```bash
cd alternatives/unified
docker build -t unified-test .
docker run -p 8080:8080 --env-file ../../.env unified-test
# Access: http://localhost:8080
```

### Test Separate
```bash
cd alternatives/separate
# Start backend
docker run -p 3002:3002 --env-file ../../.env backend-image

# Start frontend (in another terminal)
docker run -p 8080:8080 -e BACKEND_URL=http://localhost:3002 frontend-image
# Access: http://localhost:8080
```

---

## 🔒 Security Considerations

### Hybrid (Primary)
- ✅ Single service = no service-to-service auth
- ✅ Trust proxy configured for nginx
- ✅ CORS allows no-origin (same service)
- ✅ Rate limiting per client IP

### Unified
- ✅ Simplest security model
- ✅ No proxy = no trust proxy needed
- ✅ No CORS issues (same origin)
- ✅ Direct Node.js handling

### Separate
- ⚠️ Service-to-service auth required
- ⚠️ CORS must be configured
- ⚠️ Backend must allow frontend origin
- ✅ Network-level isolation

---

## 💡 Tips

1. **Start with Hybrid** - It's the recommended option for most use cases
2. **Test locally** - Use Docker Compose to verify before deploying
3. **Check costs** - Separate services = 2x Cloud Run costs
4. **Monitor performance** - All options have good observability
5. **Read the docs** - Each option has detailed documentation

---

**Need help choosing?** Check the [Architecture Comparison](../docs/alternatives/ARCHITECTURE_COMPARISON.md) or start with the primary hybrid deployment.



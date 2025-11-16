# Deployment Architecture Comparison

## Overview

This application can be deployed in **three different architectures**. This document helps you choose the right one.

## 🏗️ Architecture Options

### Option 1: Unified Deployment (Recommended for Most) ✅

**Single Cloud Run service** with both frontend and backend in one container.

```
User → Cloud Run (Frontend + Backend in 1 container) → Datadog API
```

**Files**:
- `Dockerfile.unified`
- `server/index-unified.js`
- `deploy-cloud-run-unified.sh`

### Option 2: Sidecar Deployment (Hybrid) 🔄

**Single Cloud Run service** with 3 containers: nginx (main) + backend (sidecar) + Datadog (sidecar).

```
User → Cloud Run [nginx + backend sidecar + Datadog sidecar] → Datadog API
```

**Files**:
- `Dockerfile.sidecar`
- `nginx-sidecar.conf`
- `cloudbuild-sidecar.yaml`
- `deploy-cloud-run-sidecar.sh`

### Option 3: Separate Deployment ⚠️

**Two Cloud Run services**: Frontend (nginx) + Backend (Node.js).

```
User → Cloud Run (Frontend/nginx) → Cloud Run (Backend/Node.js) → Datadog API
```

**Files**:
- `Dockerfile.frontend` + `Dockerfile.backend`
- `nginx.conf` + `server/index.js`
- `deploy-cloud-run.sh`

---

## 📊 Detailed Comparison

| Aspect | Unified | Sidecar | Separate |
|--------|---------|---------|----------|
| **Services** | 1 Cloud Run service | 1 Cloud Run service | 2 Cloud Run services |
| **Containers** | 1 container | 3 containers | 2 services (1 container each) |
| **Complexity** | ⭐ Low | ⭐⭐ Medium | ⭐⭐⭐ High |
| **Authentication** | ✅ Not needed | ✅ Not needed (localhost) | ⚠️ Requires allUsers or tokens |
| **CORS** | ✅ Not needed | ✅ Not needed | ⚠️ Required |
| **Deployment Time** | ✅ ~5-7 minutes | ⚠️ ~7-10 minutes | ⚠️ ~10-15 minutes |
| **Cost (monthly)** | ✅ $5-25 | ⚠️ $8-32 | ⚠️ $10-40 |
| **Monitoring** | ✅ Single service | ✅ Single service (3 containers) | ⚠️ Two services |
| **Logs** | ✅ All in one place | ✅ All in one place | ⚠️ Scattered |
| **Latency** | ✅ Direct | ✅ ~2-3ms (localhost) | ⚠️ +50-100ms (network) |
| **Scalability** | ⚠️ Scale together | ⚠️ Scale together | ✅ Independent |
| **nginx Benefits** | ❌ No | ✅ Yes | ✅ Yes |
| **Separation** | ❌ No | ✅ Yes (containers) | ✅ Yes (services) |
| **Resource Allocation** | Shared | Per container | Per service |
| **Security** | ✅ App-level | ✅ App-level | ✅ App-level |
| **Maintenance** | ⭐⭐⭐ Easy | ⭐⭐ Medium | ⭐ Harder |

---

## 🎯 When to Use Each

### ✅ Use Unified Deployment When:

1. **You want simplicity** - One container, one deployment
2. **You want lowest costs** - Most cost-effective option
3. **You don't need nginx** - Node.js static serving is sufficient
4. **You don't need separation** - Frontend/backend can share container
5. **You're starting fresh** - Simplest architecture
6. **Cost is top priority** - Lowest resource usage

**Recommended for**: Small applications, MVPs, cost-conscious projects, simple deployments

### 🔄 Use Sidecar Deployment When:

1. **You want nginx benefits** - Caching, static file optimization, proven reliability
2. **You want separation** - Frontend and backend in different containers
3. **You don't want separate services** - Want lower costs than 2 services
4. **You have existing nginx config** - Easy to port
5. **You want container-level isolation** - Separate resources per container
6. **You want flexibility** - Update backend without touching frontend

**Recommended for**: Medium applications, teams with nginx expertise, hybrid requirements

### ⚠️ Use Separate Deployment When:

1. **You need independent scaling** - Frontend traffic >> backend traffic (or vice versa)
2. **You have separate teams** - Different teams manage frontend and backend
3. **You want microservices** - Service isolation requirements
4. **You need different update cadences** - Frontend updates independent of backend
5. **You already have separate services** - Migration cost not worth it
6. **Compliance requirements** - Need service-to-service authentication

**Recommended for**: Large applications, microservices architecture, separate teams, enterprise

---

## 💰 Cost Analysis

### Unified Deployment Costs

**Single Service Configuration**:
```
Service: datadog-cspm-report-generator
- Memory: 1Gi
- CPU: 1
- Min instances: 0
- Max instances: 10
```

**Monthly Costs**:
- **Low traffic** (1000 req/month): ~$5
- **Medium traffic** (10,000 req/month): ~$15
- **High traffic** (100,000 req/month): ~$25

### Separate Deployment Costs

**Frontend Service**:
```
Service: datadog-cspm-report-generator
- Memory: 256Mi
- CPU: 1
- Min instances: 0
- Max instances: 10
```

**Backend Service**:
```
Service: datadog-cspm-report-generator-api
- Memory: 512Mi
- CPU: 1
- Min instances: 0
- Max instances: 10
```

**Monthly Costs**:
- **Low traffic** (1000 req/month): ~$10
- **Medium traffic** (10,000 req/month): ~$25
- **High traffic** (100,000 req/month): ~$40

**Cost Savings with Unified**: 40-50% 💰

---

## 🚀 Performance Comparison

### Response Time Analysis

#### Unified Deployment
```
User Request → Cloud Run → Response
         ↓
    Direct processing
         ↓
    API call to Datadog
         ↓
    Response
```

**Average Response Time**: 2-5 seconds (for findings)
- Network: ~50ms
- Processing: ~2-5s
- No proxy overhead ✅

#### Separate Deployment
```
User Request → Frontend Cloud Run → Backend Cloud Run → Response
         ↓              ↓                    ↓
    Static file    Nginx proxy        API processing
         ↓              ↓                    ↓
    For API:      +50-100ms           API call to Datadog
                    proxy                   ↓
                                       Response
```

**Average Response Time**: 2.1-5.1 seconds (for findings)
- Network: ~50ms
- Proxy overhead: +50-100ms ⚠️
- Processing: ~2-5s
- Total: Slightly slower

---

## 🔒 Security Comparison

### Security Features (Both Architectures)

| Security Layer | Unified | Separate |
|----------------|---------|----------|
| **HTTPS/TLS** | ✅ Yes | ✅ Yes |
| **Rate Limiting** | ✅ Yes (50 req/15min) | ✅ Yes (50 req/15min) |
| **Request Validation** | ✅ Yes (Zod) | ✅ Yes (Zod) |
| **API Key Protection** | ✅ Yes (Secret Manager) | ✅ Yes (Secret Manager) |
| **Security Headers** | ✅ Yes (Helmet) | ✅ Yes (Helmet) |
| **Input Sanitization** | ✅ Yes | ✅ Yes |
| **CORS Protection** | N/A (same origin) | ✅ Yes (required) |
| **Service-to-Service Auth** | N/A (same service) | ⚠️ Optional (adds complexity) |

**Security Score**: Both architectures are equally secure! ✅

---

## 🔄 Migration Guide

### From Separate to Unified

**Time Required**: ~30 minutes

**Steps**:
1. ✅ Deploy unified service: `./deploy-cloud-run-unified.sh`
2. ✅ Test thoroughly (all functionality)
3. ✅ Update DNS (if using custom domain)
4. ✅ Monitor for 24-48 hours
5. ✅ Delete old separate services

**Rollback**: Keep old services running during testing phase

### From Unified to Separate

**Time Required**: ~1 hour

**Steps**:
1. ✅ Deploy separate services: `./deploy-cloud-run.sh`
2. ✅ Configure IAM (allUsers on both services)
3. ✅ Test CORS configuration
4. ✅ Update DNS (if using custom domain)
5. ✅ Monitor for 24-48 hours
6. ✅ Delete old unified service

---

## 📋 Quick Decision Matrix

Answer these questions:

1. **Do you need to scale frontend and backend independently?**
   - No → **Unified** ✅
   - Yes → **Separate** ⚠️

2. **Do you have separate teams for frontend and backend?**
   - No → **Unified** ✅
   - Yes → **Separate** ⚠️

3. **Is cost a major concern?**
   - Yes → **Unified** ✅ (40-50% cheaper)
   - No → Either works

4. **Do you want simplicity?**
   - Yes → **Unified** ✅
   - No → Either works

5. **Do you have compliance requirements for service isolation?**
   - No → **Unified** ✅
   - Yes → **Separate** ⚠️

**Score**:
- 4-5 "Unified" answers → **Use Unified Deployment** ✅
- 3+ "Separate" answers → **Use Separate Deployment** ⚠️

---

## 🎯 Recommendation

### For This Application: **Unified Deployment** ✅

**Reasons**:

1. ✅ **Tight Coupling**: Frontend and backend are part of the same application
2. ✅ **Similar Traffic**: Frontend requests always result in backend API calls
3. ✅ **Single Team**: Likely managed by same team/person
4. ✅ **Cost Savings**: 40-50% cheaper
5. ✅ **Simpler**: Easier to deploy, monitor, and maintain
6. ✅ **No Auth Issues**: Eliminates service-to-service authentication complexity

**Unless**:
- ⚠️ You need to scale services independently
- ⚠️ You have separate teams
- ⚠️ Compliance requires service isolation

---

## 📚 Deployment Guides

### Option 1: Unified Deployment (Recommended)

**Quick Start**:
```bash
./deploy-cloud-run-unified.sh
```

**Documentation**: `UNIFIED_DEPLOYMENT_GUIDE.md`

### Option 2: Separate Deployment

**Quick Start**:
```bash
./deploy-cloud-run.sh
```

**Documentation**: 
- `docs/deployment/CLOUD_RUN_DEPLOYMENT.md`
- `NGINX_BACKEND_AUTH_QUICK_REFERENCE.md` (for auth setup)

---

## 🧪 Testing Checklist

After deployment, test these:

- [ ] Health check works (`/health`)
- [ ] Frontend loads (`/`)
- [ ] API keys validation works (`/api/test-keys`)
- [ ] Findings count works (`/api/findings/count`)
- [ ] Findings fetch works (`/api/findings`)
- [ ] PDF export works
- [ ] Rate limiting works (try 51+ requests)
- [ ] Error handling works (invalid API keys)
- [ ] SPA routing works (refresh on different routes)
- [ ] Logs show in Cloud Logging
- [ ] Datadog APM traces appear (if enabled)

---

## 📊 Summary Table

| Criteria | Winner |
|----------|--------|
| **Simplicity** | ✅ Unified |
| **Cost** | ✅ Unified |
| **Performance** | ✅ Unified (slightly) |
| **Security** | 🤝 Equal |
| **Scalability** | ⚠️ Separate |
| **Team Flexibility** | ⚠️ Separate |
| **Maintenance** | ✅ Unified |
| **Deployment Speed** | ✅ Unified |
| **Monitoring** | ✅ Unified |

**Overall Winner for Most Use Cases**: **Unified Deployment** ✅

---

## 🤔 Still Not Sure?

**Start with Unified** ✅

You can always migrate to separate services later if you need independent scaling or team separation. It's easier to split than to combine.

**Migration is easy both ways** (see Migration Guide above).

---

## 💡 Pro Tips

1. **Development**: Use separate servers for hot reload
   ```bash
   npm run dev  # Frontend (hot reload)
   node server/index.js  # Backend
   ```

2. **Production**: Use unified deployment for simplicity
   ```bash
   ./deploy-cloud-run-unified.sh
   ```

3. **Testing**: Test locally before deploying
   ```bash
   npm run build
   node server/index-unified.js
   ```

4. **Monitoring**: Use Cloud Logging for both architectures
   ```bash
   gcloud logging read "resource.type=cloud_run_revision" --limit=50
   ```

5. **Cost Optimization**: Start with min-instances=0 for both architectures

---

## 🎯 Final Recommendation

**Use Unified Deployment** unless you have specific requirements for separate services.

Deploy now:
```bash
./deploy-cloud-run-unified.sh
```

Questions? See `UNIFIED_DEPLOYMENT_GUIDE.md` for full details.


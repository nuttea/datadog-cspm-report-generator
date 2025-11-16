# All Deployment Options - Quick Visual Comparison

## 🎯 Three Ways to Deploy

```
┌─────────────────────────────────────────────────────────────────────┐
│                     DEPLOYMENT OPTIONS                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  1. UNIFIED (✅ Recommended for Most)                              │
│     One service, one container                                     │
│     Cost: $5-25/month                                              │
│                                                                     │
│  2. SIDECAR (🔄 Hybrid Approach)                                   │
│     One service, three containers                                  │
│     Cost: $8-32/month                                              │
│                                                                     │
│  3. SEPARATE (⚠️ Advanced Use Cases)                               │
│     Two services, two containers                                   │
│     Cost: $10-40/month                                             │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## 📊 Quick Comparison Table

| Feature | Unified ✅ | Sidecar 🔄 | Separate ⚠️ |
|---------|-----------|-----------|------------|
| **Simplicity** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐ |
| **Cost** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐ |
| **nginx** | ❌ | ✅ | ✅ |
| **Separation** | ❌ | ✅ (containers) | ✅ (services) |
| **Auth Setup** | None | None | Complex |
| **Deployment Time** | 5-7 min | 7-10 min | 10-15 min |
| **Maintenance** | Easy | Medium | Hard |

## 🏗️ Architecture Diagrams

### Option 1: Unified Deployment ✅

```
┌───────────────────────────────────────────────┐
│   Single Cloud Run Service                   │
│                                               │
│   ┌───────────────────────────────────────┐  │
│   │  One Container                        │  │
│   │                                       │  │
│   │  ┌─────────────────────────────────┐ │  │
│   │  │ Node.js Express                 │ │  │
│   │  │ • Serves static files (dist/)   │ │  │
│   │  │ • Handles API endpoints         │ │  │
│   │  │ • Port 8080                     │ │  │
│   │  └─────────────────────────────────┘ │  │
│   │                                       │  │
│   │  Resources: 1 CPU / 1 GB             │  │
│   └───────────────────────────────────────┘  │
│                                               │
│   Cost: $5-25/month                           │
└───────────────────────────────────────────────┘
```

**Deploy**: `./deploy-cloud-run-unified.sh`

### Option 2: Sidecar Deployment 🔄

```
┌───────────────────────────────────────────────┐
│   Single Cloud Run Service                   │
│                                               │
│   ┌───────────────────────────────────────┐  │
│   │  Main: nginx (port 8080)            │  │
│   │  • Serves static files               │  │
│   │  • Proxies /api → localhost:3002     │  │
│   │  Resources: 500m CPU / 256 MB        │  │
│   └───────────────────────────────────────┘  │
│                 ↓ localhost                   │
│   ┌───────────────────────────────────────┐  │
│   │  Sidecar 1: Backend (port 3002)     │  │
│   │  • API endpoints                     │  │
│   │  • Security, validation              │  │
│   │  Resources: 1 CPU / 768 MB           │  │
│   └───────────────────────────────────────┘  │
│                 ↓ localhost                   │
│   ┌───────────────────────────────────────┐  │
│   │  Sidecar 2: Datadog (port 8126)     │  │
│   │  • APM traces, metrics               │  │
│   │  Resources: 250m CPU / 256 MB        │  │
│   └───────────────────────────────────────┘  │
│                                               │
│   Total: 1.75 CPU / 1.25 GB                   │
│   Cost: $8-32/month                           │
└───────────────────────────────────────────────┘
```

**Deploy**: `./deploy-cloud-run-sidecar.sh`

### Option 3: Separate Deployment ⚠️

```
┌────────────────────────────────┐
│  Cloud Run Service 1           │
│                                │
│  ┌──────────────────────────┐ │
│  │ nginx                    │ │
│  │ • Static files           │ │
│  │ • Proxy /api → Service 2 │ │
│  │ Port 8080                │ │
│  └──────────────────────────┘ │
│                                │
│  256 MB / 1 CPU                │
└────────────────────────────────┘
         │
         │ HTTPS (network)
         │ + Auth token needed!
         ▼
┌────────────────────────────────┐
│  Cloud Run Service 2           │
│                                │
│  ┌──────────────────────────┐ │
│  │ Node.js Backend          │ │
│  │ • API endpoints          │ │
│  │ • Security               │ │
│  │ Port 8080                │ │
│  └──────────────────────────┘ │
│                                │
│  512 MB / 1 CPU                │
└────────────────────────────────┘

Total: 768 MB / 2 CPUs (across 2 services)
Cost: $10-40/month
```

**Deploy**: `./deploy-cloud-run.sh`

## 🎯 Decision Tree

```
                    START
                      │
                      ▼
        ┌─────────────────────────┐
        │ Do you need nginx       │
        │ benefits? (caching,     │
        │ static optimization)    │
        └──────┬───────────┬──────┘
              NO          YES
               │           │
               ▼           ▼
        ┌──────────┐  ┌──────────────┐
        │ Do you   │  │ Do you need  │
        │ need     │  │ independent  │
        │ container│  │ scaling?     │
        │separation?│  │              │
        └─┬────┬───┘  └───┬──────┬───┘
         NO  YES         NO     YES
          │   │           │      │
          ▼   ▼           ▼      ▼
      ┌────────┐    ┌────────────┐  ┌──────────┐
      │UNIFIED │    │  SIDECAR   │  │ SEPARATE │
      │   ✅    │    │     🔄     │  │    ⚠️     │
      └────────┘    └────────────┘  └──────────┘
```

## 💰 Cost Breakdown

### Monthly Costs by Traffic Level

```
                   Low      Medium     High
                 (1K req)  (10K req)  (100K req)
┌──────────────┬──────────┬──────────┬──────────┐
│ Unified ✅    │   $5     │   $15    │   $25    │
├──────────────┼──────────┼──────────┼──────────┤
│ Sidecar 🔄    │   $8     │   $18    │   $32    │
├──────────────┼──────────┼──────────┼──────────┤
│ Separate ⚠️   │   $10    │   $25    │   $40    │
└──────────────┴──────────┴──────────┴──────────┘

Savings with Unified vs Separate: 40-50% 💰
```

## ⚡ Deployment Time

```
Unified:   ▓▓▓▓▓░░░░░░░░░░░░░░░░  5-7 minutes
Sidecar:   ▓▓▓▓▓▓▓░░░░░░░░░░░░░░  7-10 minutes
Separate:  ▓▓▓▓▓▓▓▓▓▓░░░░░░░░░░  10-15 minutes
```

## 🛠️ Complexity

```
Unified:   ▓░░░░░░░░░  10% (Simplest)
Sidecar:   ▓▓▓▓░░░░░░  40% (Medium)
Separate:  ▓▓▓▓▓▓▓░░░  70% (Complex)
```

## 🎯 Use Case Matrix

| Your Situation | Best Option |
|----------------|-------------|
| **Starting fresh, want simple** | Unified ✅ |
| **Cost is priority** | Unified ✅ |
| **Want nginx + separation** | Sidecar 🔄 |
| **Have existing nginx config** | Sidecar 🔄 |
| **Need independent scaling** | Separate ⚠️ |
| **Separate frontend/backend teams** | Separate ⚠️ |
| **Microservices architecture** | Separate ⚠️ |
| **Compliance requires isolation** | Separate ⚠️ |

## 📋 Feature Comparison

```
Feature                    Unified  Sidecar  Separate
─────────────────────────────────────────────────────
Services                      1        1        2
Containers                    1        3        2
Authentication needed         ❌       ❌       ⚠️
CORS configuration           ❌       ❌       ⚠️
nginx benefits               ❌       ✅       ✅
Container separation         ❌       ✅       ✅
Service separation           ❌       ❌       ✅
Independent scaling          ❌       ❌       ✅
Localhost communication      N/A      ✅       ❌
Resource allocation      Shared    Per cont. Per svc
Deployment complexity      Low      Medium    High
Maintenance effort         Low      Medium    High
```

## 🚀 Quick Start Commands

### Option 1: Unified

```bash
export GCP_PROJECT_ID="your-project-id"
export DD_API_KEY="..."
export DD_APP_KEY="..."
export GEMINI_API_KEY="..."

./deploy-cloud-run-unified.sh
```

### Option 2: Sidecar

```bash
export GCP_PROJECT_ID="your-project-id"
export DD_API_KEY="..."
export DD_APP_KEY="..."
export GEMINI_API_KEY="..."

./deploy-cloud-run-sidecar.sh
```

### Option 3: Separate

```bash
export GCP_PROJECT_ID="your-project-id"
export DD_API_KEY="..."
export DD_APP_KEY="..."
export GEMINI_API_KEY="..."

./deploy-cloud-run.sh

# Must also configure IAM
gcloud run services add-iam-policy-binding datadog-cspm-report-generator-api \
  --region=us-central1 --member='allUsers' --role='roles/run.invoker'
```

## 📚 Documentation Links

| Option | Guide |
|--------|-------|
| **Unified** | [UNIFIED_DEPLOYMENT_GUIDE.md](./UNIFIED_DEPLOYMENT_GUIDE.md) |
| **Sidecar** | [SIDECAR_DEPLOYMENT_GUIDE.md](./SIDECAR_DEPLOYMENT_GUIDE.md) |
| **Separate** | [docs/deployment/CLOUD_RUN_DEPLOYMENT.md](./docs/deployment/CLOUD_RUN_DEPLOYMENT.md) |
| **Comparison** | [DEPLOYMENT_ARCHITECTURE_COMPARISON.md](./DEPLOYMENT_ARCHITECTURE_COMPARISON.md) |

## 🏆 Recommendations

### For Most Users → Unified ✅

```
✅ Simplest
✅ Cheapest
✅ Fastest to deploy
✅ Easiest to maintain

Use unless you have specific needs for nginx or separation.
```

### For nginx Users → Sidecar 🔄

```
✅ nginx benefits
✅ Container separation
✅ Still single service (no auth complexity)
✅ 30-40% cheaper than separate

Use if you need nginx but don't want 2 services.
```

### For Microservices → Separate ⚠️

```
✅ True service isolation
✅ Independent scaling
✅ Team separation
✅ Different update cadences

Use only if you need true service separation.
```

## 🎉 Final Recommendation

**Start with Unified** ✅ unless you:
- Need nginx benefits → Use **Sidecar** 🔄
- Need independent scaling → Use **Separate** ⚠️

You can always migrate between options later!

---

## 🚀 Deploy Now

Choose your option and run:

```bash
# Unified (recommended for most)
./deploy-cloud-run-unified.sh

# Sidecar (for nginx users)
./deploy-cloud-run-sidecar.sh

# Separate (for microservices)
./deploy-cloud-run.sh
```

**Questions?** See the detailed guides linked above!


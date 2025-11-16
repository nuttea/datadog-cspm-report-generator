# Local Testing Guide - Sidecar Architecture

## Quick Start

### Prerequisites

1. **Docker Desktop** must be installed and running
2. **API Keys** in `.env` file

### 1. Setup Environment

Create `.env` file in project root:

```bash
# Datadog API Keys
DD_API_KEY=your-datadog-api-key
DD_APP_KEY=your-datadog-app-key

# Gemini API Key (optional for local testing)
GEMINI_API_KEY=your-gemini-api-key
```

### 2. Run Test Script

```bash
./test-sidecar-local.sh
```

This script will:
- ✅ Build Docker images for nginx and backend
- ✅ Start all 3 containers (nginx, backend, Datadog agent)
- ✅ Run health checks
- ✅ Test API endpoints
- ✅ Verify container networking

### 3. Access Application

Once running, access at:
- **Frontend**: http://localhost:8080
- **Backend Health**: http://localhost:8080/backend-health
- **API**: http://localhost:8080/api/*

## Architecture

```
┌─────────────────────────────────────────────┐
│   Docker Compose Network (app-network)     │
│                                             │
│   ┌─────────────────────────────────────┐  │
│   │  nginx:8080                         │  │
│   │  • Serves frontend                  │  │
│   │  • Proxies /api → backend:3002      │  │
│   └───────────────┬─────────────────────┘  │
│                   │ Docker network          │
│                   ▼                         │
│   ┌─────────────────────────────────────┐  │
│   │  backend:3002                       │  │
│   │  • API endpoints                    │  │
│   │  • Sends traces → datadog:8126      │  │
│   └───────────────┬─────────────────────┘  │
│                   │ Docker network          │
│                   ▼                         │
│   ┌─────────────────────────────────────┐  │
│   │  datadog:8126/8125                  │  │
│   │  • Collects APM traces              │  │
│   │  • Collects metrics                 │  │
│   └─────────────────────────────────────┘  │
│                                             │
└─────────────────────────────────────────────┘
```

## Manual Testing

### Start Services

```bash
# Build images
docker-compose -f docker-compose-sidecar.yaml build

# Start all services
docker-compose -f docker-compose-sidecar.yaml up -d

# View logs
docker-compose -f docker-compose-sidecar.yaml logs -f
```

### Test Endpoints

```bash
# Health check
curl http://localhost:8080/health

# Backend health check
curl http://localhost:8080/backend-health

# Test API keys
curl -X POST http://localhost:8080/api/test-keys \
  -H "Content-Type: application/json" \
  -d '{
    "apiKey": "your-api-key",
    "appKey": "your-app-key",
    "region": "US1"
  }'

# Get findings count
curl -X POST http://localhost:8080/api/findings/count \
  -H "Content-Type: application/json" \
  -d '{
    "apiKey": "your-api-key",
    "appKey": "your-app-key",
    "region": "US1"
  }'
```

### View Logs

```bash
# All containers
docker-compose -f docker-compose-sidecar.yaml logs -f

# Specific container
docker-compose -f docker-compose-sidecar.yaml logs -f nginx
docker-compose -f docker-compose-sidecar.yaml logs -f backend
docker-compose -f docker-compose-sidecar.yaml logs -f datadog
```

### Stop Services

```bash
docker-compose -f docker-compose-sidecar.yaml down
```

### Clean Up Everything

```bash
# Stop and remove containers, networks, volumes
docker-compose -f docker-compose-sidecar.yaml down -v

# Remove images
docker-compose -f docker-compose-sidecar.yaml down --rmi all
```

## Troubleshooting

### Issue: "Cannot connect to Docker daemon"

**Solution**: Start Docker Desktop

### Issue: "Port 8080 already in use"

**Solution**: Stop other services using port 8080
```bash
# Find process using port 8080
lsof -i :8080

# Stop it or use different port
docker-compose -f docker-compose-sidecar.yaml down
```

### Issue: "Backend not reachable"

**Check nginx logs**:
```bash
docker-compose -f docker-compose-sidecar.yaml logs nginx
```

**Check backend logs**:
```bash
docker-compose -f docker-compose-sidecar.yaml logs backend
```

**Verify network connectivity**:
```bash
docker-compose -f docker-compose-sidecar.yaml exec nginx ping backend
```

### Issue: "API returns 400/401 errors"

**Cause**: Invalid API keys in `.env` file

**Solution**: Update `.env` with valid Datadog API keys

### Issue: "Slow response times"

**Cause**: First build or cold start

**Solution**: Wait a few seconds for services to warm up

## Differences from Cloud Run

| Aspect | Docker Compose | Cloud Run |
|--------|----------------|-----------|
| **Networking** | Service names (e.g., `backend:3002`) | `localhost:3002` |
| **nginx config** | `nginx-docker-compose.conf` | `nginx-sidecar.conf` |
| **Startup** | All start independently | Container dependencies |
| **Secrets** | Environment variables | Secret Manager |
| **Monitoring** | Basic Datadog agent | Serverless-init |

## Tips

1. **Build once, test many times**: Images are cached after first build
2. **Use logs extensively**: `docker-compose logs -f` is your friend
3. **Test incrementally**: Start with health checks, then API endpoints
4. **Watch for errors**: Both nginx and backend logs show useful errors
5. **Clean start**: Use `down -v` to start fresh if issues occur

## Next Steps

After local testing succeeds:

1. ✅ Verify all features work locally
2. ✅ Check logs for any errors
3. ✅ Test with real API keys
4. ✅ Deploy to Cloud Run: `./deploy-cloud-run-sidecar.sh`

## Quick Commands Reference

```bash
# Start
./test-sidecar-local.sh

# Stop
docker-compose -f docker-compose-sidecar.yaml down

# Restart
docker-compose -f docker-compose-sidecar.yaml restart

# Rebuild and restart
docker-compose -f docker-compose-sidecar.yaml up -d --build

# View status
docker-compose -f docker-compose-sidecar.yaml ps

# Follow logs
docker-compose -f docker-compose-sidecar.yaml logs -f

# Clean everything
docker-compose -f docker-compose-sidecar.yaml down -v --rmi all
```

## Files Used for Local Testing

- `docker-compose-sidecar.yaml` - Compose configuration
- `nginx-docker-compose.conf` - nginx config for Docker Compose
- `Dockerfile.sidecar` - Multi-stage build for nginx and backend
- `test-sidecar-local.sh` - Automated test script
- `.env` - Environment variables (not in git)

## Success Indicators

When everything works, you should see:

```
✓ Docker is running
✓ nginx image built
✓ Backend image built
✓ nginx is healthy
✓ Backend is healthy (accessible through nginx)
✓ Frontend loads successfully (HTTP 200)
✓ nginx can reach backend via Docker network
```

🎉 **Ready to deploy to Cloud Run!**


# Scripts Directory

Utility scripts for testing, troubleshooting, and managing the Datadog CSPM Report Generator.

## Testing Scripts

### test-ai-api.sh
Comprehensive test suite for AI enrichment API endpoints.

```bash
./scripts/test-ai-api.sh
```

**Tests**:
- Single enrichment endpoint (`/api/generate-enrichment`)
- Batch enrichments endpoint (`/api/generate-enrichments`)
- Backend health check
- Error diagnostics and troubleshooting tips

**Output**: Color-coded test results with success/failure indicators

**Use When**:
- After deploying changes to AI endpoints
- Debugging enrichment failures
- Verifying Gemini API key configuration

---

### test-local.sh
Test the application locally using Docker Compose to simulate Cloud Run environment.

```bash
./scripts/test-local.sh
```

**What It Does**:
- Builds Docker images
- Starts services with docker-compose
- Runs health checks
- Opens browser for manual testing
- Provides cleanup commands

**Use When**:
- Testing deployment configuration changes
- Verifying nginx routing
- Testing sidecar architecture locally
- Before deploying to production

---

### test-iap-headers.sh
Test IAP (Identity-Aware Proxy) user header extraction from backend.

```bash
./scripts/test-iap-headers.sh
```

**Tests**:
- `/api/user` endpoint with mock IAP headers
- Header parsing and user info extraction
- Authentication flow

**Use When**:
- Testing IAP integration
- Debugging user authentication
- Verifying header parsing logic

---

### tests/test-datadog-api.js
Node.js script to test Datadog API connectivity and credentials.

```bash
node ./scripts/tests/test-datadog-api.js
```

**Tests**:
- DD_API_KEY validity
- DD_APP_KEY validity
- CSPM findings query
- API endpoint connectivity

---

### tests/test-frontend-backend-connection.sh
Test connectivity between frontend and backend.

```bash
./scripts/tests/test-frontend-backend-connection.sh
```

**Tests**:
- Backend health endpoint
- API endpoints  
- CORS configuration
- Request/response flow

---

## Troubleshooting Scripts

### troubleshoot-sidecar.sh
Comprehensive diagnostics for Cloud Run sidecar deployment.

```bash
./scripts/troubleshoot-sidecar.sh
```

**Diagnostics**:
- Service configuration
- Container status
- Environment variables
- Network connectivity
- Recent logs
- Common issues

**Output**: Detailed report with recommendations

**Use When**:
- Deployment fails or service is unhealthy
- 500/503 errors in production
- Container startup issues
- Network or connectivity problems

---

### verify-credentials.sh
Verify all required API keys and credentials.

```bash
./scripts/verify-credentials.sh
```

**Checks**:
- Datadog API key (DD_API_KEY)
- Datadog APP key (DD_APP_KEY)
- Gemini API key (GEMINI_API_KEY)
- Google Cloud project configuration
- API connectivity for each service

**Use When**:
- Initial setup
- After rotating credentials
- Debugging API authentication errors
- Before deployment

---

## Usage Patterns

### Pre-Deployment Checklist

```bash
# 1. Verify credentials
./scripts/verify-credentials.sh

# 2. Test locally
./scripts/test-local.sh

# 3. Test AI API (if backend running)
./scripts/test-ai-api.sh
```

### Post-Deployment Verification

```bash
# 1. Test AI endpoints in production
./scripts/test-ai-api.sh

# 2. If issues, troubleshoot
./scripts/troubleshoot-sidecar.sh
```

### Development Workflow

```bash
# While developing:
npm run dev:all                    # Start frontend + backend

# In another terminal:
./scripts/test-ai-api.sh          # Test AI endpoints
./scripts/tests/test-datadog-api.js  # Test Datadog API
```

---

## Environment Variables

Most scripts read from `.env` file in project root. Required variables:

```bash
# Datadog
DD_API_KEY=your_api_key
DD_APP_KEY=your_app_key
DD_SITE=datadoghq.com

# Google Gemini
GEMINI_API_KEY=your_gemini_api_key

# Google Cloud
GCP_PROJECT_ID=your_project_id
GCP_REGION=us-central1
```

---

## Adding New Scripts

When adding new scripts:

1. **Location**: Place in `scripts/` or `scripts/tests/` (for test-specific scripts)
2. **Permissions**: Make executable with `chmod +x script-name.sh`
3. **Shebang**: Start with `#!/bin/bash`
4. **Documentation**: Add usage comments at top of file
5. **Error Handling**: Use `set -e` for fail-fast behavior
6. **Output**: Use colors for better readability:
   ```bash
   GREEN='\033[0;32m'
   RED='\033[0;31m'
   NC='\033[0m'  # No Color
   ```
7. **Update This README**: Document the new script

---

## Script Dependencies

### Required Tools

- `bash` - All scripts
- `curl` - API testing scripts
- `jq` - JSON parsing
- `gcloud` - Cloud-related scripts
- `node` - Node.js test scripts
- `docker` & `docker-compose` - test-local.sh

### Installing Dependencies

```bash
# macOS
brew install jq

# Ubuntu/Debian
sudo apt-get install jq curl

# Google Cloud SDK
# https://cloud.google.com/sdk/docs/install
```

---

## Related Documentation

- [Troubleshooting Guide](../docs/troubleshooting/) - Common issues and fixes
- [Deployment Guide](../docs/deployment/) - Deployment procedures  
- [Testing Guide](../docs/testing/) - Testing strategies
- [AGENTS.md](../AGENTS.md) - AI assistant guide with script examples

---

## Quick Reference

| Script | Purpose | When to Use |
|--------|---------|-------------|
| `test-ai-api.sh` | Test AI endpoints | After deployment, debugging AI issues |
| `test-local.sh` | Test with Docker | Before production deploy |
| `test-iap-headers.sh` | Test IAP integration | Debugging auth issues |
| `troubleshoot-sidecar.sh` | Diagnose Cloud Run | Production errors, 500/503 |
| `verify-credentials.sh` | Check API keys | Setup, after key rotation |
| `tests/test-datadog-api.js` | Test Datadog API | Debugging Datadog connectivity |
| `tests/test-frontend-backend-connection.sh` | Test API flow | Frontend/backend issues |



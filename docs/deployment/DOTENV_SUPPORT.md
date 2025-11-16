# .env File Support for Deployment Script

**Date:** November 15, 2025  
**Feature:** Automatic `.env` file loading in deployment script

---

## Overview

The `deploy-cloud-run.sh` script now automatically loads environment variables from a `.env` file if present in the project root. This makes deployment configuration easier and more convenient.

---

## Quick Start

### 1. Create .env file

```bash
# Copy the example
cp .env.deployment.example .env

# Or create manually
cat > .env << EOF
GCP_PROJECT_ID=your-gcp-project-id
GCP_REGION=us-central1
DOMAIN_BASE=platform-engineering-demo.dev
EOF
```

### 2. Run deployment

```bash
# The script automatically loads .env
./deploy-cloud-run.sh
```

That's it! No need to export environment variables manually.

---

## What Gets Loaded

The deployment script loads these variables from `.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `GCP_PROJECT_ID` | Your GCP Project ID | `your-project-id` (must be set) |
| `GCP_REGION` | GCP region for deployment | `us-central1` |
| `DOMAIN_BASE` | Base domain for services | `platform-engineering-demo.dev` |

---

## Example .env File

```bash
# Deployment Configuration
GCP_PROJECT_ID=my-company-production
GCP_REGION=us-central1
DOMAIN_BASE=platform-engineering-demo.dev
```

---

## How It Works

When you run `./deploy-cloud-run.sh`:

1. ✅ Script checks if `.env` file exists
2. ✅ If found, loads all variables (ignoring comments)
3. ✅ Displays confirmation message
4. ✅ Proceeds with deployment using loaded values

**Output:**
```
Loading environment variables from .env file...
✓ Environment variables loaded from .env

================================
Cloud Run Deployment Script
================================

✓ Using Project: my-company-production
✓ Region: us-central1
✓ Backend Service: datadog-cspm-report-generator-api
...
```

---

## Variable Precedence

If you set variables in multiple places, this is the order of precedence (highest to lowest):

1. **Inline with command** (highest)
   ```bash
   GCP_PROJECT_ID=override-value ./deploy-cloud-run.sh
   ```

2. **Exported in shell**
   ```bash
   export GCP_PROJECT_ID=my-project
   ./deploy-cloud-run.sh
   ```

3. **From .env file**
   ```bash
   # .env file
   GCP_PROJECT_ID=my-project
   ```

4. **Default values** (lowest)
   ```bash
   # Script defaults if not set anywhere
   GCP_REGION=us-central1
   ```

---

## Security

### ✅ Safe to Include in .env

These are **non-sensitive** deployment configuration:

```bash
GCP_PROJECT_ID=my-project      # ✅ Safe
GCP_REGION=us-central1         # ✅ Safe
DOMAIN_BASE=example.com        # ✅ Safe
```

### ❌ Never Include in .env

These are **sensitive credentials** and should use Secret Manager:

```bash
DD_API_KEY=abc123...           # ❌ Use Secret Manager
DD_APP_KEY=xyz789...           # ❌ Use Secret Manager
GEMINI_API_KEY=gemini-key...   # ❌ Use Secret Manager
```

### Best Practices

- ✅ **DO** use `.env` for deployment configuration (project, region, domain)
- ✅ **DO** add `.env` to `.gitignore` (already done)
- ✅ **DO** use Google Secret Manager for API keys
- ❌ **DON'T** commit `.env` files to version control
- ❌ **DON'T** put sensitive credentials in `.env`

---

## Troubleshooting

### Issue: .env file not being loaded

**Check:**
```bash
# Verify file exists in project root
ls -la .env

# Check file has correct format
cat .env
```

**Solution:**
- Ensure `.env` is in the project root (same directory as `deploy-cloud-run.sh`)
- Ensure no Windows line endings (use Unix format)
- Ensure variable format is: `KEY=value` (no spaces around `=`)

### Issue: Variables not taking effect

**Check variable precedence:**
```bash
# Option 1: Clear exported variables
unset GCP_PROJECT_ID GCP_REGION DOMAIN_BASE

# Option 2: Check what's currently set
echo $GCP_PROJECT_ID
```

**Solution:**
- Exported shell variables override `.env` file
- Either unset shell variables or update your exports

### Issue: Comments in .env causing issues

**Solution:**
The script automatically filters out comments (lines starting with `#`):

```bash
# This is a comment - ignored
GCP_PROJECT_ID=my-project  # This works fine
```

---

## Migration Guide

### If You're Currently Using Exports

**Before:**
```bash
export GCP_PROJECT_ID="my-project"
export GCP_REGION="us-central1"
export DOMAIN_BASE="platform-engineering-demo.dev"
./deploy-cloud-run.sh
```

**After (with .env):**
```bash
# Create .env once
cat > .env << EOF
GCP_PROJECT_ID=my-project
GCP_REGION=us-central1
DOMAIN_BASE=platform-engineering-demo.dev
EOF

# Then just run
./deploy-cloud-run.sh
```

### If You're Using Inline Variables

**Before:**
```bash
GCP_PROJECT_ID=my-project GCP_REGION=us-central1 ./deploy-cloud-run.sh
```

**After (with .env):**
```bash
# Create .env once
echo "GCP_PROJECT_ID=my-project" > .env
echo "GCP_REGION=us-central1" >> .env

# Then just run
./deploy-cloud-run.sh
```

---

## Additional Resources

- **[Complete Env Variables Reference](./ENV_VARIABLES.md)** - All environment variables explained
- **[Deployment Checklist](./DEPLOYMENT_CHECKLIST.md)** - Step-by-step deployment guide
- **[Quick Deploy Guide](./QUICK_DEPLOY.md)** - Fast track deployment
- **[Security Setup](../../SECURITY_FIXES_COMPLETE.md)** - Security best practices

---

## Summary

✅ **Automatic .env loading** - No manual exports needed  
✅ **Simpler workflow** - Just create `.env` once  
✅ **Safe defaults** - Falls back if `.env` missing  
✅ **Secure** - Only non-sensitive config in `.env`  
✅ **Flexible** - Can still override with exports or inline  

---

**Last Updated:** November 15, 2025


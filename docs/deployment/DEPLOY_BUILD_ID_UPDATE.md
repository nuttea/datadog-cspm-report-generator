# ✅ Deploy Script Updated - Using BUILD_ID Tags

## Summary

The `deploy-cloud-run.sh` script has been updated to use **immutable image tags** (BUILD_ID) instead of the `latest` tag when deploying to Cloud Run. This ensures consistent, traceable deployments.

---

## What Changed

### Before ❌
```yaml
containers:
  - name: nginx-main
    image: gcr.io/${PROJECT_ID}/datadog-cspm-report-generator-nginx:latest
  - name: backend-sidecar
    image: gcr.io/${PROJECT_ID}/datadog-cspm-report-generator-backend:latest
```

**Problem**: Using `:latest` tags makes it difficult to:
- Track which exact build is deployed
- Roll back to specific versions
- Debug issues with specific builds
- Ensure consistency across environments

### After ✅
```yaml
containers:
  - name: nginx-main
    image: gcr.io/${PROJECT_ID}/datadog-cspm-report-generator-nginx:${BUILD_ID}
  - name: backend-sidecar
    image: gcr.io/${PROJECT_ID}/datadog-cspm-report-generator-backend:${BUILD_ID}
```

**Benefits**:
- ✅ **Immutable deployments** - Each deployment uses a specific build
- ✅ **Traceability** - Know exactly which build is running
- ✅ **Easy rollback** - Can redeploy any previous BUILD_ID
- ✅ **Consistency** - Same images used across testing and production
- ✅ **Debugging** - Can correlate issues with specific builds

---

## How It Works

### 1. Cloud Build Creates Images with Two Tags

From `cloudbuild.yaml`:
```yaml
images:
  - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator-nginx:latest'
  - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator-nginx:$BUILD_ID'
  - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator-backend:latest'
  - 'gcr.io/$PROJECT_ID/datadog-cspm-report-generator-backend:$BUILD_ID'
```

Each build creates:
- `:latest` - Always points to the most recent build
- `:$BUILD_ID` - Immutable tag for this specific build (e.g., `abc123-def456-789`)

### 2. Deploy Script Captures BUILD_ID

```bash
# Capture BUILD_ID from Cloud Build
BUILD_OUTPUT=$(gcloud builds submit \
    --config cloudbuild.yaml \
    --substitutions="${SUBSTITUTIONS}" \
    --project=$PROJECT_ID \
    --format="value(id)" \
    . 2>&1)

# Extract BUILD_ID from output
BUILD_ID=$(echo "$BUILD_OUTPUT" | tail -n 1)
```

### 3. Service YAML Uses BUILD_ID

```bash
cat > /tmp/cloud-run-sidecar-service.yaml <<EOF
...
containers:
  - name: nginx-main
    image: gcr.io/${PROJECT_ID}/datadog-cspm-report-generator-nginx:${BUILD_ID}
  - name: backend-sidecar
    image: gcr.io/${PROJECT_ID}/datadog-cspm-report-generator-backend:${BUILD_ID}
...
EOF
```

---

## Deployment Output

The script now shows BUILD_ID information:

```bash
================================================================
Building Container Images (Cloud Build)
================================================================

Building nginx (main) and backend (sidecar) images...
✓ Images built successfully
✓ Build ID: abc123-def456-789

================================================================
Deploying Sidecar Service
================================================================

Generating service configuration with build ID: abc123-def456-789
✓ Generated Cloud Run service configuration
...

================================================================
Deployment Complete!
================================================================

Architecture Details:
  ✓ Main Container: nginx (frontend + proxy)
  ✓ Sidecar 1: Node.js backend (port 3002)
  ✓ Sidecar 2: Datadog serverless-init
  ✓ Total resources: 1.75 CPU / 1.25 GB memory
  ✓ Container dependencies configured
  ✓ Build ID: abc123-def456-789

Deployed Images:
  ✓ Nginx: gcr.io/project-id/datadog-cspm-report-generator-nginx:abc123-def456-789
  ✓ Backend: gcr.io/project-id/datadog-cspm-report-generator-backend:abc123-def456-789
  ✓ Datadog: gcr.io/datadoghq/serverless-init:latest
```

---

## Usage

### Standard Deployment

```bash
./deploy-cloud-run.sh
```

The script will:
1. Build images with Cloud Build
2. Capture the BUILD_ID
3. Deploy using that specific BUILD_ID
4. Display the BUILD_ID in the output

### View Deployed Build ID

Check which BUILD_ID is currently deployed:

```bash
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='value(spec.template.spec.containers[0].image)'
```

Output:
```
gcr.io/your-project/datadog-cspm-report-generator-nginx:abc123-def456-789
```

---

## Rollback to Previous Build

If you need to roll back to a previous build:

### 1. Find Available Build IDs

```bash
gcloud container images list-tags \
  gcr.io/$PROJECT_ID/datadog-cspm-report-generator-nginx \
  --limit=10
```

Output:
```
DIGEST        TAGS                      TIMESTAMP
sha256:abc... latest,abc123-def456-789 2025-11-16T10:30:00
sha256:xyz... xyz456-uvw789-123        2025-11-15T15:20:00
sha256:mno... mno789-pqr012-456        2025-11-14T09:10:00
```

### 2. Create Service YAML with Old BUILD_ID

```bash
# Set the BUILD_ID you want to roll back to
OLD_BUILD_ID="xyz456-uvw789-123"

# Modify the deploy script or manually create YAML
export BUILD_ID=$OLD_BUILD_ID
# Then run the deployment section
```

### 3. Or Manually Deploy

```bash
gcloud run services update datadog-cspm-report-generator \
  --region=us-central1 \
  --image=gcr.io/$PROJECT_ID/datadog-cspm-report-generator-nginx:xyz456-uvw789-123
```

---

## Benefits

### 1. **Traceability**
- Know exactly which build is deployed
- Correlate logs and errors with specific builds
- Link builds to git commits/PRs

### 2. **Reliability**
- Immutable images prevent unexpected changes
- Can verify image checksums
- Consistent behavior across deployments

### 3. **Debugging**
- Reproduce issues with specific BUILD_ID
- Compare different builds easily
- Test specific builds in staging

### 4. **Auditing**
- Track deployment history
- Compliance and security audits
- Change management records

### 5. **Easy Rollback**
- Roll back to any previous BUILD_ID
- No need to rebuild old code
- Fast recovery from issues

---

## Best Practices

### 1. Tag Builds with Git SHA

In your CI/CD pipeline, also tag with git commit SHA:

```yaml
# cloudbuild.yaml
images:
  - 'gcr.io/$PROJECT_ID/app:$BUILD_ID'
  - 'gcr.io/$PROJECT_ID/app:$SHORT_SHA'
  - 'gcr.io/$PROJECT_ID/app:latest'
```

### 2. Keep Build History

Don't delete old images immediately:
- Keep last 10-20 builds
- Or keep builds from last 30 days
- Use GCR lifecycle policies

### 3. Document Deployments

Keep a record:
```bash
echo "$(date): Deployed BUILD_ID $BUILD_ID" >> deployment-log.txt
```

### 4. Automate Rollback

Create a rollback script:
```bash
#!/bin/bash
# rollback.sh
PREVIOUS_BUILD_ID=$(gcloud run revisions list \
  --service=datadog-cspm-report-generator \
  --limit=2 \
  --format='value(metadata.name)' | tail -n 1)

gcloud run services update-traffic datadog-cspm-report-generator \
  --to-revisions=$PREVIOUS_BUILD_ID=100
```

---

## Technical Details

### BUILD_ID Format

Cloud Build generates BUILD_IDs in this format:
```
abc123-def456-789
```

- Unique for each build
- Sortable (chronological)
- Human-readable (somewhat)

### Image Tags in GCR

After a build, you'll have:
```
gcr.io/project-id/app:latest          # Mutable, always latest
gcr.io/project-id/app:abc123-def456   # Immutable, specific build
gcr.io/project-id/app@sha256:abc...   # Immutable, content hash
```

### Cloud Run Revisions

Each deployment creates a new revision:
- Revision name includes timestamp
- Can route traffic to specific revisions
- Can roll back by routing traffic to old revision

---

## Files Modified

| File | Changes |
|------|---------|
| `deploy-cloud-run.sh` | Capture BUILD_ID and use in service YAML |
| (Service YAML) | Generated dynamically with BUILD_ID tags |

### Key Changes in `deploy-cloud-run.sh`

**Lines 201-218**: Capture BUILD_ID
```bash
BUILD_OUTPUT=$(gcloud builds submit \
    --format="value(id)" \
    ...)
BUILD_ID=$(echo "$BUILD_OUTPUT" | tail -n 1)
```

**Line 248**: Nginx image with BUILD_ID
```yaml
image: gcr.io/${PROJECT_ID}/datadog-cspm-report-generator-nginx:${BUILD_ID}
```

**Line 274**: Backend image with BUILD_ID
```yaml
image: gcr.io/${PROJECT_ID}/datadog-cspm-report-generator-backend:${BUILD_ID}
```

**Lines 421-424**: Display deployed images
```bash
echo -e "${BLUE}Deployed Images:${NC}"
echo -e "  Nginx: ...nginx:$BUILD_ID"
echo -e "  Backend: ...backend:$BUILD_ID"
```

---

## Testing

### Verify BUILD_ID is Used

1. Run deployment:
```bash
./deploy-cloud-run.sh
```

2. Check output for BUILD_ID:
```
✓ Build ID: abc123-def456-789
```

3. Verify deployed images:
```bash
gcloud run services describe datadog-cspm-report-generator \
  --region=us-central1 \
  --format='yaml(spec.template.spec.containers[].image)'
```

Expected output:
```yaml
spec:
  template:
    spec:
      containers:
      - image: gcr.io/project-id/datadog-cspm-report-generator-nginx:abc123-def456-789
      - image: gcr.io/project-id/datadog-cspm-report-generator-backend:abc123-def456-789
```

---

## Summary

✅ **Deployment now uses BUILD_ID tags for immutable, traceable deployments**  
✅ **Easy to identify which build is running**  
✅ **Simple rollback to previous builds**  
✅ **Better debugging and auditing**  
✅ **Production-ready deployment strategy**

---

**Updated**: November 16, 2025  
**Status**: ✅ Ready for Production

Deploy with confidence! 🚀


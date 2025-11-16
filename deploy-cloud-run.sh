#!/bin/bash

# Cloud Run Sidecar Deployment Script
# Deploys a single Cloud Run service with:
# - Main container: nginx (frontend)
# - Sidecar 1: Node.js backend
# - Sidecar 2: Datadog serverless-init

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Load environment variables from .env file if it exists
if [ -f .env ]; then
    echo -e "${BLUE}Loading environment variables from .env file...${NC}"
    export $(grep -v '^#' .env | xargs)
    echo -e "${GREEN}✓${NC} Environment variables loaded from .env"
    echo ""
fi

# Configuration
PROJECT_ID="${GCP_PROJECT_ID:-your-project-id}"
REGION="${GCP_REGION:-us-central1}"
SERVICE_NAME="datadog-cspm-report-generator"

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Cloud Run Sidecar Deployment Script${NC}"
echo -e "${BLUE}Main: nginx | Sidecars: backend + datadog${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Check if gcloud is installed
if ! command -v gcloud &> /dev/null; then
    echo -e "${RED}Error: gcloud CLI is not installed${NC}"
    echo "Please install it from: https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Check if project ID is set
if [ "$PROJECT_ID" == "your-project-id" ]; then
    echo -e "${RED}Error: Please set GCP_PROJECT_ID environment variable${NC}"
    echo "Example: export GCP_PROJECT_ID=my-project"
    exit 1
fi

echo -e "${GREEN}✓${NC} Using Project: ${BLUE}$PROJECT_ID${NC}"
echo -e "${GREEN}✓${NC} Region: ${BLUE}$REGION${NC}"
echo -e "${GREEN}✓${NC} Service Name: ${BLUE}$SERVICE_NAME${NC}"
echo ""

# Set project
echo -e "${YELLOW}Setting GCP project...${NC}"
gcloud config set project $PROJECT_ID

# Get project number
echo -e "${YELLOW}Getting project number...${NC}"
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')
echo -e "${GREEN}✓${NC} Project number: ${BLUE}$PROJECT_NUMBER${NC}"

# Generate service URL
SERVICE_URL="https://${SERVICE_NAME}-${PROJECT_NUMBER}.${REGION}.run.app"
echo -e "${GREEN}✓${NC} Expected Service URL: ${BLUE}$SERVICE_URL${NC}"

# Enable required APIs
echo -e "${YELLOW}Enabling required APIs...${NC}"
gcloud services enable \
    cloudbuild.googleapis.com \
    run.googleapis.com \
    containerregistry.googleapis.com \
    secretmanager.googleapis.com

echo ""
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Setting up Secrets${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Function to create or update a secret (only if changed)
create_or_update_secret() {
    local secret_name=$1
    local secret_value=$2
    
    if [ -z "$secret_value" ]; then
        echo -e "${YELLOW}⚠️  $secret_name not found in environment${NC}"
        return 1
    fi
    
    # Check if secret exists
    if gcloud secrets describe $secret_name --project=$PROJECT_ID &> /dev/null; then
        # Get the latest version of the secret
        local existing_value=$(gcloud secrets versions access latest --secret="$secret_name" --project=$PROJECT_ID 2>/dev/null)
        
        # Compare with new value
        if [ "$existing_value" = "$secret_value" ]; then
            echo -e "${GREEN}✓${NC} Secret $secret_name is up to date (no change)"
            return 0
        fi
        
        echo -e "${BLUE}Secret $secret_name exists but value changed, adding new version...${NC}"
        echo -n "$secret_value" | gcloud secrets versions add $secret_name --data-file=- --project=$PROJECT_ID
        echo -e "${GREEN}✓${NC} Updated secret: $secret_name"
    else
        echo -e "${BLUE}Creating secret $secret_name...${NC}"
        echo -n "$secret_value" | gcloud secrets create $secret_name --data-file=- --project=$PROJECT_ID
        echo -e "${GREEN}✓${NC} Created secret: $secret_name"
    fi
    
    return 0
}

# Track if any secrets were missing
SECRETS_MISSING=0

# Create/update secrets from environment variables
echo -e "${YELLOW}Checking and creating secrets...${NC}"

if ! create_or_update_secret "DD_API_KEY" "$DD_API_KEY"; then
    SECRETS_MISSING=1
fi

if ! create_or_update_secret "DD_APP_KEY" "$DD_APP_KEY"; then
    SECRETS_MISSING=1
fi

if ! create_or_update_secret "GEMINI_API_KEY" "$GEMINI_API_KEY"; then
    SECRETS_MISSING=1
fi

echo ""

# If any secrets are missing, prompt user
if [ $SECRETS_MISSING -eq 1 ]; then
    echo -e "${YELLOW}⚠️  Warning: Some API keys not found in environment${NC}"
    echo -e "${YELLOW}You can set them in your .env file or export them before running this script${NC}"
    echo ""
    read -p "Continue without missing secrets? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
else
    echo -e "${GREEN}✓${NC} All secrets are configured"
fi

# Grant Cloud Run service account access to secrets
echo ""
echo -e "${YELLOW}Granting Cloud Run access to secrets...${NC}"
SERVICE_ACCOUNT="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

for SECRET_NAME in DD_API_KEY DD_APP_KEY GEMINI_API_KEY; do
    if gcloud secrets describe $SECRET_NAME --project=$PROJECT_ID &> /dev/null; then
        gcloud secrets add-iam-policy-binding $SECRET_NAME \
            --member="serviceAccount:${SERVICE_ACCOUNT}" \
            --role="roles/secretmanager.secretAccessor" \
            --project=$PROJECT_ID &> /dev/null || true
        echo -e "${GREEN}✓${NC} Granted access to $SECRET_NAME"
    fi
done

echo ""
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}RUM Configuration${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Check for RUM credentials (will be passed to Cloud Build)
if [ -n "$VITE_DD_RUM_APPLICATION_ID" ] && [ -n "$VITE_DD_RUM_CLIENT_TOKEN" ]; then
    echo -e "${GREEN}✓${NC} RUM credentials found (will be passed to Cloud Build)"
    echo -e "  Application ID: ${BLUE}${VITE_DD_RUM_APPLICATION_ID:-5823923b-72b3-45cd-992e-293a404e64d1}${NC}"
    echo -e "  Environment: ${BLUE}${VITE_DD_ENV:-production}${NC}"
    echo -e "  Service: ${BLUE}${VITE_DD_SERVICE:-datadog-cspm-report-generator}${NC}"
else
    echo -e "${GREEN}✓${NC} Using default RUM credentials from cloudbuild.yaml"
    echo -e "  Application ID: ${BLUE}5823923b-72b3-45cd-992e-293a404e64d1${NC}"
    echo -e "  Environment: ${BLUE}production${NC}"
    echo -e "  Service: ${BLUE}datadog-cspm-report-generator${NC}"
fi

echo ""
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Building Container Images (Cloud Build)${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Build both nginx and backend images using Cloud Build
echo -e "${YELLOW}Building nginx (main) and backend (sidecar) images...${NC}"

# Prepare substitutions for RUM variables
SUBSTITUTIONS="_VITE_DD_RUM_APPLICATION_ID=${VITE_DD_RUM_APPLICATION_ID:-5823923b-72b3-45cd-992e-293a404e64d1}"
SUBSTITUTIONS="${SUBSTITUTIONS},_VITE_DD_RUM_CLIENT_TOKEN=${VITE_DD_RUM_CLIENT_TOKEN:-pub5c31987694f93e5ee9013fde51af3081}"
SUBSTITUTIONS="${SUBSTITUTIONS},_VITE_DD_SITE=${VITE_DD_SITE:-datadoghq.com}"
SUBSTITUTIONS="${SUBSTITUTIONS},_VITE_DD_SERVICE=${VITE_DD_SERVICE:-datadog-cspm-report-generator}"
SUBSTITUTIONS="${SUBSTITUTIONS},_VITE_DD_ENV=${VITE_DD_ENV:-production}"
SUBSTITUTIONS="${SUBSTITUTIONS},_VITE_DD_VERSION=${VITE_DD_VERSION:-1.0.1}"

# Capture BUILD_ID from Cloud Build
BUILD_OUTPUT=$(gcloud builds submit \
    --config cloudbuild.yaml \
    --substitutions="${SUBSTITUTIONS}" \
    --project=$PROJECT_ID \
    --format="value(id)" \
    . 2>&1)

# Extract BUILD_ID from output
BUILD_ID=$(echo "$BUILD_OUTPUT" | tail -n 1)

if [ -z "$BUILD_ID" ]; then
    echo -e "${RED}Error: Failed to capture BUILD_ID from Cloud Build${NC}"
    exit 1
fi

echo -e "${GREEN}✓${NC} Images built successfully"
echo -e "${GREEN}✓${NC} Build ID: ${BLUE}$BUILD_ID${NC}"

echo ""
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Deploying Sidecar Service${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Create Cloud Run service YAML with sidecar architecture
# Using BUILD_ID tag for immutable image references
echo -e "${YELLOW}Generating service configuration with build ID: ${BUILD_ID}${NC}"
cat > /tmp/cloud-run-sidecar-service.yaml <<EOF
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: ${SERVICE_NAME}
  labels:
    cloud.googleapis.com/location: ${REGION}
spec:
  template:
    metadata:
      annotations:
        run.googleapis.com/execution-environment: gen2
        run.googleapis.com/container-dependencies: '{"nginx-main":["backend-sidecar","datadog-sidecar"]}'
    spec:
      containerConcurrency: 80
      timeoutSeconds: 300
      serviceAccountName: ${SERVICE_ACCOUNT}
      
      containers:
      # Main container: nginx (frontend + proxy)
      - name: nginx-main
        image: gcr.io/${PROJECT_ID}/datadog-cspm-report-generator-nginx:${BUILD_ID}
        ports:
        - name: http1
          containerPort: 8080
        resources:
          limits:
            cpu: "500m"
            memory: "256Mi"
        startupProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 10
          timeoutSeconds: 3
          periodSeconds: 5
          failureThreshold: 5
        livenessProbe:
          httpGet:
            path: /health
            port: 8080
          periodSeconds: 10
          timeoutSeconds: 3
          failureThreshold: 3
      
      # Sidecar 1: Backend (Node.js API)
      - name: backend-sidecar
        image: gcr.io/${PROJECT_ID}/datadog-cspm-report-generator-backend:${BUILD_ID}
        env:
        - name: NODE_ENV
          value: "production"
        - name: PORT
          value: "3002"
        - name: DD_SERVICE
          value: "datadog-cspm-report-generator"
        - name: DD_ENV
          value: "production"
        - name: DD_VERSION
          value: "1.0.1"
        - name: DD_SITE
          value: "datadoghq.com"
        - name: DD_TRACE_ENABLED
          value: "true"
        - name: DD_LOGS_INJECTION
          value: "true"
        - name: DD_RUNTIME_METRICS_ENABLED
          value: "true"
        - name: DD_AGENT_HOST
          value: "localhost"
        - name: DD_TRACE_AGENT_PORT
          value: "8126"
        - name: DD_DOGSTATSD_PORT
          value: "8125"
        - name: DD_API_KEY
          valueFrom:
            secretKeyRef:
              name: DD_API_KEY
              key: latest
        - name: DD_APP_KEY
          valueFrom:
            secretKeyRef:
              name: DD_APP_KEY
              key: latest
        - name: GEMINI_API_KEY
          valueFrom:
            secretKeyRef:
              name: GEMINI_API_KEY
              key: latest
        resources:
          limits:
            cpu: "1000m"
            memory: "768Mi"
        startupProbe:
          httpGet:
            path: /health
            port: 3002
          initialDelaySeconds: 5
          timeoutSeconds: 3
          periodSeconds: 5
          failureThreshold: 5
        livenessProbe:
          httpGet:
            path: /health
            port: 3002
          periodSeconds: 10
          timeoutSeconds: 3
          failureThreshold: 3
      
      # Sidecar 2: Datadog serverless-init
      - name: datadog-sidecar
        image: gcr.io/datadoghq/serverless-init:latest
        env:
        - name: DD_API_KEY
          valueFrom:
            secretKeyRef:
              name: DD_API_KEY
              key: latest
        - name: DD_SITE
          value: "datadoghq.com"
        - name: DD_SERVICE
          value: "datadog-cspm-report-generator"
        - name: DD_ENV
          value: "production"
        - name: DD_VERSION
          value: "1.0.1"
        - name: DD_APM_ENABLED
          value: "true"
        - name: DD_APM_NON_LOCAL_TRAFFIC
          value: "true"
        - name: DD_DOGSTATSD_NON_LOCAL_TRAFFIC
          value: "true"
        - name: DD_LOG_LEVEL
          value: "info"
        resources:
          limits:
            cpu: "250m"
            memory: "256Mi"
        startupProbe:
          tcpSocket:
            port: 8126
          initialDelaySeconds: 5
          timeoutSeconds: 3
          periodSeconds: 5
          failureThreshold: 3
EOF

echo -e "${GREEN}✓${NC} Generated Cloud Run service configuration"

# Deploy using the YAML configuration
echo -e "${YELLOW}Deploying service with sidecar architecture...${NC}"
gcloud run services replace /tmp/cloud-run-sidecar-service.yaml \
    --region=$REGION \
    --project=$PROJECT_ID

# Make the service publicly accessible
echo -e "${YELLOW}Configuring public access...${NC}"
gcloud run services add-iam-policy-binding $SERVICE_NAME \
    --region=$REGION \
    --member="allUsers" \
    --role="roles/run.invoker" \
    --project=$PROJECT_ID

echo -e "${GREEN}✓${NC} Service deployed at: ${BLUE}$SERVICE_URL${NC}"

# Clean up temporary files
rm -f /tmp/cloud-run-sidecar-service.yaml
echo -e "${GREEN}✓${NC} Cleaned up temporary files"

echo ""
echo -e "${GREEN}================================================================${NC}"
echo -e "${GREEN}Deployment Complete!${NC}"
echo -e "${GREEN}================================================================${NC}"
echo ""
echo -e "${BLUE}Service URL:${NC}"
echo -e "${GREEN}✓${NC} Application: ${BLUE}$SERVICE_URL${NC}"
echo ""
echo -e "${BLUE}Architecture Details:${NC}"
echo -e "  ${GREEN}✓${NC} Main Container: nginx (frontend + proxy)"
echo -e "  ${GREEN}✓${NC} Sidecar 1: Node.js backend (port 3002)"
echo -e "  ${GREEN}✓${NC} Sidecar 2: Datadog serverless-init"
echo -e "  ${GREEN}✓${NC} Total resources: 1.75 CPU / 1.25 GB memory"
echo -e "  ${GREEN}✓${NC} Container dependencies configured"
echo -e "  ${GREEN}✓${NC} Build ID: ${BLUE}$BUILD_ID${NC}"
echo ""
echo -e "${BLUE}Benefits of Sidecar Architecture:${NC}"
echo -e "  ${GREEN}✓${NC} Separation of concerns (nginx vs backend)"
echo -e "  ${GREEN}✓${NC} No service-to-service auth (same service)"
echo -e "  ${GREEN}✓${NC} No CORS issues (localhost communication)"
echo -e "  ${GREEN}✓${NC} Independent resource allocation per container"
echo -e "  ${GREEN}✓${NC} Backend can be scaled/updated independently"
echo -e "  ${GREEN}✓${NC} Full Datadog APM observability"
echo ""
echo -e "${BLUE}Deployed Images:${NC}"
echo -e "  ${GREEN}✓${NC} Nginx: ${BLUE}gcr.io/$PROJECT_ID/datadog-cspm-report-generator-nginx:$BUILD_ID${NC}"
echo -e "  ${GREEN}✓${NC} Backend: ${BLUE}gcr.io/$PROJECT_ID/datadog-cspm-report-generator-backend:$BUILD_ID${NC}"
echo -e "  ${GREEN}✓${NC} Datadog: ${BLUE}gcr.io/datadoghq/serverless-init:latest${NC}"
echo ""
echo -e "${BLUE}Available endpoints:${NC}"
echo -e "  ${GREEN}✓${NC} Frontend: ${BLUE}$SERVICE_URL${NC}"
echo -e "  ${GREEN}✓${NC} Health Check: ${BLUE}$SERVICE_URL/health${NC}"
echo -e "  ${GREEN}✓${NC} API: ${BLUE}$SERVICE_URL/api/*${NC}"
echo -e "  ${GREEN}✓${NC} Backend Health: ${BLUE}$SERVICE_URL/backend-health${NC}"
echo ""
echo -e "${BLUE}Next Steps:${NC}"
echo ""
echo -e "${BLUE}1. Test the deployment:${NC}"
echo "   ${GREEN}curl $SERVICE_URL/health${NC}"
echo "   ${GREEN}curl $SERVICE_URL/backend-health${NC}"
echo ""
echo -e "${BLUE}2. Open the application:${NC}"
echo "   ${GREEN}$SERVICE_URL${NC}"
echo ""
echo -e "${BLUE}3. View Datadog Monitoring:${NC}"
echo "   - Backend APM: ${GREEN}https://app.datadoghq.com/apm/traces${NC}"
if [ -n "$VITE_DD_RUM_APPLICATION_ID" ]; then
    echo "   - Frontend RUM: ${GREEN}https://app.datadoghq.com/rum/sessions${NC}"
    echo "   - Filter by service: ${GREEN}datadog-cspm-report-generator${NC}"
fi
echo ""
echo -e "${BLUE}4. Monitor containers:${NC}"
echo "   ${GREEN}gcloud run services describe $SERVICE_NAME --region=$REGION${NC}"
echo ""
echo -e "${BLUE}5. View logs:${NC}"
echo "   ${GREEN}gcloud logging read \"resource.type=cloud_run_revision AND resource.labels.service_name=$SERVICE_NAME\" --limit=50${NC}"
echo ""

# Show RUM status
if [ -n "$VITE_DD_RUM_APPLICATION_ID" ]; then
    echo -e "${GREEN}✓ Deployment successful with RUM enabled!${NC}"
    echo -e "  Check browser console for RUM initialization message"
else
    echo -e "${GREEN}✓ Sidecar deployment successful!${NC}"
    echo -e "  ${YELLOW}Note: RUM not enabled. Set VITE_DD_RUM_* variables to enable${NC}"
fi
echo ""


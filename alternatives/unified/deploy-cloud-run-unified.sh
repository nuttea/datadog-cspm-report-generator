#!/bin/bash

# Unified Cloud Run Deployment Script
# Deploys a single Cloud Run service with both frontend and backend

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
echo -e "${BLUE}Unified Cloud Run Deployment Script${NC}"
echo -e "${BLUE}Single service with frontend + backend${NC}"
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

# Get project number for Cloud Run URL generation
echo -e "${YELLOW}Getting project number...${NC}"
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')
echo -e "${GREEN}✓${NC} Project number: ${BLUE}$PROJECT_NUMBER${NC}"

# Generate deterministic Cloud Run URL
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
    echo -e "${YELLOW}Example:${NC}"
    echo -e "  ${BLUE}export DD_API_KEY='your-key-here'${NC}"
    echo -e "  ${BLUE}export DD_APP_KEY='your-key-here'${NC}"
    echo -e "  ${BLUE}export GEMINI_API_KEY='your-key-here'${NC}"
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
echo -e "${BLUE}Building and Deploying Unified Service${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Build the Docker image using Cloud Build
echo -e "${YELLOW}Building unified Docker image...${NC}"
BUILD_OUTPUT=$(gcloud builds submit \
    --config cloudbuild-unified.yaml \
    --project=$PROJECT_ID \
    . 2>&1)

echo "$BUILD_OUTPUT"

# Extract BUILD_ID from output
BUILD_ID=$(echo "$BUILD_OUTPUT" | grep -oE '[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}' | head -1)

if [ -z "$BUILD_ID" ]; then
  echo -e "${RED}✗ Failed to extract BUILD_ID${NC}"
  exit 1
fi

echo -e "${GREEN}✓${NC} Build ID: ${BLUE}${BUILD_ID}${NC}"

echo -e "${YELLOW}Deploying unified service with Datadog sidecar...${NC}"

# Create Cloud Run service YAML with Datadog sidecar
# Add timestamp to force new revision
DEPLOY_TIMESTAMP=$(date +%s)

cat > /tmp/cloud-run-service.yaml <<EOF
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
        deploy-timestamp: "${DEPLOY_TIMESTAMP}"
    spec:
      containerConcurrency: 80
      timeoutSeconds: 300
      serviceAccountName: ${PROJECT_NUMBER}-compute@developer.gserviceaccount.com
      
      containers:
      # Main application container (frontend + backend)
      - name: app
        image: gcr.io/${PROJECT_ID}/${SERVICE_NAME}:${BUILD_ID}
        ports:
        - name: http1
          containerPort: 8080
        env:
        - name: NODE_ENV
          value: "production"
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
            memory: "1Gi"
        startupProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 15
          timeoutSeconds: 10
          periodSeconds: 10
          failureThreshold: 5
        
      # Datadog sidecar container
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
            cpu: "500m"
            memory: "256Mi"
        startupProbe:
          tcpSocket:
            port: 8126
          initialDelaySeconds: 5
          timeoutSeconds: 3
          periodSeconds: 10
          failureThreshold: 3
      
      volumes: []
EOF

echo -e "${GREEN}✓${NC} Generated Cloud Run service configuration with Datadog sidecar"

# Deploy using the YAML configuration
echo -e "${YELLOW}Deploying service...${NC}"
gcloud run services replace /tmp/cloud-run-service.yaml \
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
echo -e "${GREEN}✓${NC} Datadog sidecar configured and running"

# Clean up temporary files
rm -f /tmp/cloud-run-service.yaml
echo -e "${GREEN}✓${NC} Cleaned up temporary files"

echo ""
echo -e "${GREEN}================================================================${NC}"
echo -e "${GREEN}Deployment Complete!${NC}"
echo -e "${GREEN}================================================================${NC}"
echo ""
echo -e "${BLUE}Service URL:${NC}"
echo -e "${GREEN}✓${NC} Application: ${BLUE}$SERVICE_URL${NC}"
echo ""
echo -e "${BLUE}Service Details:${NC}"
echo -e "  ${GREEN}✓${NC} Single service with frontend + backend"
echo -e "  ${GREEN}✓${NC} Datadog APM sidecar enabled"
echo -e "  ${GREEN}✓${NC} Trace correlation with Winston logging"
echo -e "  ${GREEN}✓${NC} Runtime metrics collection enabled"
echo -e "  ${GREEN}✓${NC} No CORS issues (same origin)"
echo -e "  ${GREEN}✓${NC} No service-to-service auth needed"
echo -e "  ${GREEN}✓${NC} Simpler architecture"
echo ""
echo -e "${BLUE}Available endpoints:${NC}"
echo -e "  ${GREEN}✓${NC} Frontend: ${BLUE}$SERVICE_URL${NC}"
echo -e "  ${GREEN}✓${NC} Health Check: ${BLUE}$SERVICE_URL/health${NC}"
echo -e "  ${GREEN}✓${NC} API: ${BLUE}$SERVICE_URL/api/*${NC}"
echo ""
echo -e "${BLUE}Next Steps:${NC}"
echo ""
echo -e "${BLUE}1. Test the deployment:${NC}"
echo "   ${GREEN}curl $SERVICE_URL/health${NC}"
echo ""
echo -e "${BLUE}2. Open the application:${NC}"
echo "   ${GREEN}$SERVICE_URL${NC}"
echo ""
echo -e "${BLUE}3. View traces in Datadog APM:${NC}"
echo "   - Navigate to: ${GREEN}APM → Traces${NC}"
echo "   - Filter by service: ${GREEN}datadog-cspm-report-generator${NC}"
echo "   - Traces will appear within 1-2 minutes"
echo ""
echo -e "${BLUE}4. View logs with trace correlation:${NC}"
echo "   - Navigate to: ${GREEN}Logs${NC}"
echo "   - Search: ${GREEN}service:datadog-cspm-report-generator${NC}"
echo "   - Click logs to see \"View Trace\" links"
echo ""
echo -e "${BLUE}5. Monitor runtime metrics:${NC}"
echo "   - Navigate to: ${GREEN}APM → Service → Runtime Metrics${NC}"
echo "   - View CPU, memory, GC stats"
echo ""
echo -e "${BLUE}6. View Cloud Run logs:${NC}"
echo "   ${GREEN}gcloud logging read \"resource.type=cloud_run_revision AND resource.labels.service_name=$SERVICE_NAME\" --limit=50${NC}"
echo ""
echo -e "${BLUE}7. (Optional) Configure custom domain:${NC}"
echo "   - Map domain to Cloud Run service"
echo "   - Update DNS records"
echo ""
echo -e "${GREEN}✓ Unified deployment with Datadog APM successful!${NC}"
echo ""


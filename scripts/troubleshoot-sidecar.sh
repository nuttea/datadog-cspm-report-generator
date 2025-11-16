#!/bin/bash

# Troubleshooting Script for Sidecar Deployment
# Helps diagnose issues with the deployed service

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

PROJECT_ID="${GCP_PROJECT_ID:-your-project-id}"
REGION="${GCP_REGION:-us-central1}"
SERVICE_NAME="datadog-cspm-report-generator"

if [ "$PROJECT_ID" == "your-project-id" ]; then
    echo -e "${RED}Error: Please set GCP_PROJECT_ID environment variable${NC}"
    exit 1
fi

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Sidecar Deployment Troubleshooting${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Get service URL
echo -e "${YELLOW}Getting service URL...${NC}"
SERVICE_URL=$(gcloud run services describe $SERVICE_NAME \
    --region=$REGION \
    --project=$PROJECT_ID \
    --format='value(status.url)')
echo -e "${GREEN}✓${NC} Service URL: ${BLUE}$SERVICE_URL${NC}"
echo ""

# Test 1: Service accessibility
echo -e "${BLUE}Test 1: Service Accessibility${NC}"
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$SERVICE_URL" || echo "000")
if [ "$FRONTEND_STATUS" == "200" ]; then
    echo -e "${GREEN}✓${NC} Frontend is accessible (HTTP $FRONTEND_STATUS)"
else
    echo -e "${RED}✗${NC} Frontend returned HTTP $FRONTEND_STATUS"
fi
echo ""

# Test 2: Health check
echo -e "${BLUE}Test 2: Health Check${NC}"
HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$SERVICE_URL/health" || echo "000")
HEALTH_BODY=$(curl -s "$SERVICE_URL/health" || echo "")
if [ "$HEALTH_STATUS" == "200" ]; then
    echo -e "${GREEN}✓${NC} Health check passed (HTTP $HEALTH_STATUS)"
    echo -e "  Response: $HEALTH_BODY"
else
    echo -e "${RED}✗${NC} Health check failed (HTTP $HEALTH_STATUS)"
    echo -e "  Response: $HEALTH_BODY"
fi
echo ""

# Test 3: Backend health check
echo -e "${BLUE}Test 3: Backend Health Check (through nginx proxy)${NC}"
BACKEND_HEALTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$SERVICE_URL/backend-health" || echo "000")
BACKEND_HEALTH_BODY=$(curl -s "$SERVICE_URL/backend-health" || echo "")
if [ "$BACKEND_HEALTH_STATUS" == "200" ]; then
    echo -e "${GREEN}✓${NC} Backend is reachable through nginx (HTTP $BACKEND_HEALTH_STATUS)"
    echo -e "  Response: $BACKEND_HEALTH_BODY"
else
    echo -e "${RED}✗${NC} Backend not reachable (HTTP $BACKEND_HEALTH_STATUS)"
    echo -e "  Response: $BACKEND_HEALTH_BODY"
    echo -e "${YELLOW}  This indicates nginx cannot reach backend on localhost:3002${NC}"
fi
echo ""

# Test 4: Container status
echo -e "${BLUE}Test 4: Container Status${NC}"
echo -e "${YELLOW}Fetching container details...${NC}"
gcloud run services describe $SERVICE_NAME \
    --region=$REGION \
    --project=$PROJECT_ID \
    --format='yaml(spec.template.spec.containers[].name)' | grep "name:" || true
echo ""

# Test 5: Recent logs
echo -e "${BLUE}Test 5: Recent Logs (Last 20 lines)${NC}"
echo ""
echo -e "${YELLOW}nginx logs:${NC}"
gcloud logging read "resource.type=cloud_run_revision AND \
    resource.labels.service_name=$SERVICE_NAME AND \
    labels.\"run.googleapis.com/container_name\"=nginx-main" \
    --limit=20 \
    --project=$PROJECT_ID \
    --format="table(timestamp,jsonPayload.message,textPayload)" 2>/dev/null || \
    echo "No nginx logs found"
echo ""

echo -e "${YELLOW}backend logs:${NC}"
gcloud logging read "resource.type=cloud_run_revision AND \
    resource.labels.service_name=$SERVICE_NAME AND \
    labels.\"run.googleapis.com/container_name\"=backend-sidecar" \
    --limit=20 \
    --project=$PROJECT_ID \
    --format="table(timestamp,jsonPayload.message,textPayload)" 2>/dev/null || \
    echo "No backend logs found"
echo ""

# Test 6: Error logs
echo -e "${BLUE}Test 6: Error Logs (Last 10)${NC}"
gcloud logging read "resource.type=cloud_run_revision AND \
    resource.labels.service_name=$SERVICE_NAME AND \
    severity>=ERROR" \
    --limit=10 \
    --project=$PROJECT_ID \
    --format="table(timestamp,severity,labels.\"run.googleapis.com/container_name\",jsonPayload.message,textPayload)" 2>/dev/null || \
    echo "No error logs found"
echo ""

# Test 7: API endpoint test
echo -e "${BLUE}Test 7: API Endpoint Test${NC}"
echo -e "${YELLOW}Testing /api/findings/count endpoint...${NC}"
API_TEST=$(curl -s -X POST "$SERVICE_URL/api/findings/count" \
    -H "Content-Type: application/json" \
    -d '{"apiKey":"test","appKey":"test","region":"US1"}' \
    -w "\nHTTP_CODE:%{http_code}" 2>&1)

HTTP_CODE=$(echo "$API_TEST" | grep "HTTP_CODE:" | cut -d: -f2)
RESPONSE=$(echo "$API_TEST" | grep -v "HTTP_CODE:")

if [ "$HTTP_CODE" == "200" ] || [ "$HTTP_CODE" == "400" ] || [ "$HTTP_CODE" == "401" ]; then
    echo -e "${GREEN}✓${NC} API endpoint is reachable (HTTP $HTTP_CODE)"
    echo -e "  Response: $RESPONSE"
else
    echo -e "${RED}✗${NC} API endpoint error (HTTP $HTTP_CODE)"
    echo -e "  Response: $RESPONSE"
fi
echo ""

# Summary
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Summary${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

if [ "$FRONTEND_STATUS" == "200" ] && [ "$BACKEND_HEALTH_STATUS" == "200" ]; then
    echo -e "${GREEN}✓ Basic connectivity is working${NC}"
    echo ""
    echo -e "${YELLOW}If the app still has errors, check:${NC}"
    echo -e "  1. Browser console for JavaScript errors"
    echo -e "  2. Network tab for failed API requests"
    echo -e "  3. API keys are valid in the request"
    echo ""
    echo -e "${BLUE}View detailed logs:${NC}"
    echo -e "  ${GREEN}gcloud logging read \"resource.labels.service_name=$SERVICE_NAME\" --limit=100${NC}"
else
    echo -e "${RED}✗ Issues detected:${NC}"
    [ "$FRONTEND_STATUS" != "200" ] && echo -e "  - Frontend not accessible"
    [ "$BACKEND_HEALTH_STATUS" != "200" ] && echo -e "  - Backend not reachable through nginx"
    echo ""
    echo -e "${YELLOW}Recommended actions:${NC}"
    echo -e "  1. Check container dependencies are set correctly"
    echo -e "  2. Verify nginx config proxies to localhost:3002"
    echo -e "  3. Check backend is listening on port 3002"
    echo -e "  4. Review deployment logs for startup errors"
fi
echo ""

echo -e "${BLUE}Quick Commands:${NC}"
echo -e "  View all logs:      ${GREEN}gcloud logging read \"resource.labels.service_name=$SERVICE_NAME\" --limit=100${NC}"
echo -e "  View nginx logs:    ${GREEN}gcloud logging read \"resource.labels.service_name=$SERVICE_NAME AND labels.container_name=nginx-main\" --limit=50${NC}"
echo -e "  View backend logs:  ${GREEN}gcloud logging read \"resource.labels.service_name=$SERVICE_NAME AND labels.container_name=backend-sidecar\" --limit=50${NC}"
echo -e "  Tail logs:          ${GREEN}gcloud logging tail \"resource.labels.service_name=$SERVICE_NAME\"${NC}"
echo ""


#!/bin/bash

# Test script to verify frontend can reach backend through nginx proxy
# This simulates what happens when a user accesses the frontend

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}Frontend to Backend Connection Test${NC}"
echo -e "${BLUE}================================${NC}"
echo ""

# Get configuration
PROJECT_ID="${GCP_PROJECT_ID:-your-project-id}"
REGION="${GCP_REGION:-us-central1}"
SERVICE_NAME_FRONTEND="datadog-cspm-report-generator"
SERVICE_NAME_BACKEND="datadog-cspm-report-generator-api"

if [ "$PROJECT_ID" == "your-project-id" ]; then
    echo -e "${RED}Error: Please set GCP_PROJECT_ID environment variable${NC}"
    exit 1
fi

echo -e "${YELLOW}Getting project number...${NC}"
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')

FRONTEND_URL="https://${SERVICE_NAME_FRONTEND}-${PROJECT_NUMBER}.${REGION}.run.app"
BACKEND_URL="https://${SERVICE_NAME_BACKEND}-${PROJECT_NUMBER}.${REGION}.run.app"

echo -e "${GREEN}✓${NC} Frontend URL: ${BLUE}$FRONTEND_URL${NC}"
echo -e "${GREEN}✓${NC} Backend URL: ${BLUE}$BACKEND_URL${NC}"
echo ""

# Test 1: Check if frontend is accessible
echo -e "${BLUE}Test 1: Checking Frontend Service Access${NC}"
echo -e "${YELLOW}Testing: $FRONTEND_URL${NC}"

FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL" || echo "000")

if [ "$FRONTEND_STATUS" == "200" ]; then
    echo -e "${GREEN}✓${NC} Frontend is accessible (HTTP $FRONTEND_STATUS)"
elif [ "$FRONTEND_STATUS" == "403" ]; then
    echo -e "${RED}✗${NC} Frontend returned 403 Forbidden"
    echo -e "${YELLOW}  → The frontend service requires authentication (no allUsers IAM)${NC}"
    echo -e "${YELLOW}  → Run: gcloud run services add-iam-policy-binding $SERVICE_NAME_FRONTEND --region=$REGION --member='allUsers' --role='roles/run.invoker'${NC}"
else
    echo -e "${RED}✗${NC} Frontend returned HTTP $FRONTEND_STATUS"
fi
echo ""

# Test 2: Check if backend is directly accessible
echo -e "${BLUE}Test 2: Checking Backend Service Direct Access${NC}"
echo -e "${YELLOW}Testing: $BACKEND_URL/api/health${NC}"

BACKEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BACKEND_URL/api/health" || echo "000")

if [ "$BACKEND_STATUS" == "200" ]; then
    echo -e "${GREEN}✓${NC} Backend is directly accessible (HTTP $BACKEND_STATUS)"
    echo -e "${GREEN}  → Backend allows allUsers${NC}"
elif [ "$BACKEND_STATUS" == "403" ]; then
    echo -e "${YELLOW}⚠${NC}  Backend returned 403 Forbidden"
    echo -e "${YELLOW}  → Backend requires authentication (no allUsers IAM)${NC}"
    echo -e "${YELLOW}  → This means nginx cannot reach it without Cloud Run identity tokens${NC}"
else
    echo -e "${RED}✗${NC} Backend returned HTTP $BACKEND_STATUS"
fi
echo ""

# Test 3: Check if backend is accessible through frontend nginx proxy
echo -e "${BLUE}Test 3: Checking Backend Through Frontend Nginx Proxy${NC}"
echo -e "${YELLOW}Testing: $FRONTEND_URL/api/health${NC}"

PROXY_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$FRONTEND_URL/api/health" || echo "000")
PROXY_RESPONSE=$(curl -s "$FRONTEND_URL/api/health" 2>/dev/null || echo "")

if [ "$PROXY_STATUS" == "200" ]; then
    echo -e "${GREEN}✓${NC} Backend is accessible through nginx proxy (HTTP $PROXY_STATUS)"
    echo -e "${GREEN}  Response: $PROXY_RESPONSE${NC}"
elif [ "$PROXY_STATUS" == "403" ]; then
    echo -e "${RED}✗${NC} Nginx proxy cannot reach backend (HTTP 403)"
    echo -e "${RED}  → Backend doesn't allow allUsers and nginx has no auth token${NC}"
    echo -e "${YELLOW}  → Solution: Allow allUsers on backend OR implement token-based proxy${NC}"
elif [ "$PROXY_STATUS" == "502" ] || [ "$PROXY_STATUS" == "503" ]; then
    echo -e "${RED}✗${NC} Nginx proxy returned HTTP $PROXY_STATUS (Bad Gateway/Service Unavailable)"
    echo -e "${RED}  → Backend is unreachable or nginx config is incorrect${NC}"
else
    echo -e "${RED}✗${NC} Nginx proxy returned HTTP $PROXY_STATUS"
fi
echo ""

# Test 4: Check backend IAM policy
echo -e "${BLUE}Test 4: Checking Backend IAM Policy${NC}"
echo -e "${YELLOW}Checking if backend allows allUsers...${NC}"

IAM_POLICY=$(gcloud run services get-iam-policy $SERVICE_NAME_BACKEND \
    --region=$REGION \
    --project=$PROJECT_ID \
    --format=json 2>/dev/null || echo "{}")

if echo "$IAM_POLICY" | grep -q "allUsers"; then
    echo -e "${GREEN}✓${NC} Backend allows allUsers (publicly accessible)"
    echo -e "${GREEN}  → Nginx can reach backend without authentication${NC}"
else
    echo -e "${RED}✗${NC} Backend does NOT allow allUsers"
    echo -e "${RED}  → Nginx cannot reach backend (no Cloud Run identity token)${NC}"
    echo -e "${YELLOW}  → To fix, run:${NC}"
    echo -e "    ${BLUE}gcloud run services add-iam-policy-binding $SERVICE_NAME_BACKEND \\${NC}"
    echo -e "    ${BLUE}  --region=$REGION \\${NC}"
    echo -e "    ${BLUE}  --member='allUsers' \\${NC}"
    echo -e "    ${BLUE}  --role='roles/run.invoker'${NC}"
fi
echo ""

# Summary
echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}Summary${NC}"
echo -e "${BLUE}================================${NC}"
echo ""

if [ "$FRONTEND_STATUS" == "200" ] && [ "$PROXY_STATUS" == "200" ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
    echo -e "${GREEN}✓ Frontend can successfully proxy requests to backend${NC}"
elif [ "$BACKEND_STATUS" == "403" ] && [ "$PROXY_STATUS" == "403" ]; then
    echo -e "${RED}✗ Backend requires authentication${NC}"
    echo -e "${RED}✗ Nginx cannot reach backend without Cloud Run identity tokens${NC}"
    echo ""
    echo -e "${YELLOW}Recommended Solution:${NC}"
    echo -e "  ${GREEN}Allow allUsers on backend (backend has app-level security):${NC}"
    echo -e "    ${BLUE}gcloud run services add-iam-policy-binding $SERVICE_NAME_BACKEND \\${NC}"
    echo -e "    ${BLUE}  --region=$REGION --member='allUsers' --role='roles/run.invoker'${NC}"
else
    echo -e "${YELLOW}⚠ Some tests failed. Review the results above.${NC}"
fi
echo ""


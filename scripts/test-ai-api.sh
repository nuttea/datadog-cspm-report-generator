#!/bin/bash

# AI Enrichment API Test Script
# Tests both local and production AI enrichment endpoints

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
LOCAL_URL="http://localhost:3002"
PROD_URL="https://datadog-cspm-report-generator-449012790678.us-central1.run.app"

echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}AI Enrichment API Test${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""

# Function to test endpoint
test_endpoint() {
  local url=$1
  local endpoint=$2
  local data=$3
  local label=$4
  
  echo -e "${YELLOW}Testing: ${label}${NC}"
  echo "URL: ${url}${endpoint}"
  echo ""
  
  response=$(curl -s -w "\n%{http_code}" -X POST "${url}${endpoint}" \
    -H "Content-Type: application/json" \
    -d "${data}")
  
  http_code=$(echo "$response" | tail -n 1)
  body=$(echo "$response" | sed '$d')
  
  if [ "$http_code" -eq 200 ]; then
    echo -e "${GREEN}✓ Status: ${http_code} OK${NC}"
    echo "$body" | jq '.'
  else
    echo -e "${RED}✗ Status: ${http_code} ERROR${NC}"
    echo "$body" | jq '.'
  fi
  
  echo ""
}

# Test 1: Single Enrichment
echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}Test 1: Single Enrichment API${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""

SINGLE_DATA='{
  "ruleId": "test-001",
  "ruleName": "S3 Bucket Public Access Vulnerability",
  "findingsCount": 5
}'

# Test production
test_endpoint "$PROD_URL" "/api/generate-enrichment" "$SINGLE_DATA" "Production - Single Enrichment"

# Test 2: Batch Enrichments
echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}Test 2: Batch Enrichments API${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""

BATCH_DATA='{
  "rules": [
    {
      "ruleId": "test-001",
      "ruleName": "S3 Bucket Public Access",
      "findingsCount": 5
    },
    {
      "ruleId": "test-002",
      "ruleName": "Unencrypted RDS Database",
      "findingsCount": 3
    }
  ]
}'

# Test production
test_endpoint "$PROD_URL" "/api/generate-enrichments" "$BATCH_DATA" "Production - Batch Enrichments"

# Test 3: Check Health
echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}Test 3: Backend Health Check${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""

echo -e "${YELLOW}Testing: Production Health${NC}"
curl -s "${PROD_URL}/health" | jq '.'
echo ""

# Summary
echo -e "${BLUE}================================================${NC}"
echo -e "${BLUE}Test Summary${NC}"
echo -e "${BLUE}================================================${NC}"
echo ""

echo -e "${YELLOW}Expected Errors:${NC}"
echo "• 503 + 'AI service error' = GEMINI_API_KEY not configured"
echo "• 400 + 'API key not valid' = Invalid GEMINI_API_KEY"
echo "• 429 + 'Quota exceeded' = Gemini API rate limit"
echo ""

echo -e "${YELLOW}How to Fix:${NC}"
echo "1. Get a Gemini API key from: https://makersuite.google.com/app/apikey"
echo "2. Add to Google Secret Manager:"
echo "   ${GREEN}gcloud secrets create GEMINI_API_KEY --data-file=- <<< 'YOUR_API_KEY'${NC}"
echo ""
echo "3. Update Cloud Run deployment script to include GEMINI_API_KEY"
echo "4. Redeploy: ${GREEN}./deploy-cloud-run.sh${NC}"
echo ""

echo -e "${BLUE}================================================${NC}"
echo -e "${GREEN}Test Complete!${NC}"
echo -e "${BLUE}================================================${NC}"


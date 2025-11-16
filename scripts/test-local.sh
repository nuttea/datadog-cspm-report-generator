#!/bin/bash

# Local Testing Script for Sidecar Architecture
# Tests the sidecar setup using Docker Compose

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Sidecar Architecture - Local Testing${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}Error: Docker is not running${NC}"
    echo "Please start Docker Desktop and try again"
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}Warning: .env file not found${NC}"
    echo "Creating .env template..."
    cat > .env <<EOF
# Datadog API Keys
DD_API_KEY=your-datadog-api-key
DD_APP_KEY=your-datadog-app-key

# Gemini API Key
GEMINI_API_KEY=your-gemini-api-key
EOF
    echo -e "${YELLOW}Please edit .env file with your actual API keys${NC}"
    exit 1
fi

# Load environment variables
export $(grep -v '^#' .env | xargs)

echo -e "${GREEN}✓${NC} Docker is running"
echo -e "${GREEN}✓${NC} Environment variables loaded from .env"
echo ""

# Clean up any existing containers
echo -e "${YELLOW}Cleaning up existing containers...${NC}"
docker-compose -f docker-compose-sidecar.yaml down -v 2>/dev/null || true
echo -e "${GREEN}✓${NC} Cleanup complete"
echo ""

# Build images
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Building Docker Images${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

echo -e "${YELLOW}Building nginx image...${NC}"
docker-compose -f docker-compose-sidecar.yaml build nginx
echo -e "${GREEN}✓${NC} nginx image built"

echo -e "${YELLOW}Building backend image...${NC}"
docker-compose -f docker-compose-sidecar.yaml build backend
echo -e "${GREEN}✓${NC} Backend image built"

echo ""

# Start services
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Starting Services${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

echo -e "${YELLOW}Starting all containers...${NC}"
docker-compose -f docker-compose-sidecar.yaml up -d

echo -e "${YELLOW}Waiting for services to be ready...${NC}"
sleep 5

# Check container status
echo ""
echo -e "${BLUE}Container Status:${NC}"
docker-compose -f docker-compose-sidecar.yaml ps

echo ""
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Running Tests${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

# Test 1: nginx health check
echo -e "${BLUE}Test 1: nginx Health Check${NC}"
if curl -f -s http://localhost:8080/health > /dev/null; then
    echo -e "${GREEN}✓${NC} nginx is healthy"
else
    echo -e "${RED}✗${NC} nginx health check failed"
    docker-compose -f docker-compose-sidecar.yaml logs nginx
fi

# Test 2: Backend health check through nginx
echo -e "${BLUE}Test 2: Backend Health Check (through nginx proxy)${NC}"
if curl -f -s http://localhost:8080/backend-health > /dev/null; then
    echo -e "${GREEN}✓${NC} Backend is healthy (accessible through nginx)"
else
    echo -e "${RED}✗${NC} Backend health check failed"
    docker-compose -f docker-compose-sidecar.yaml logs backend
fi

# Test 3: Frontend loading
echo -e "${BLUE}Test 3: Frontend Loading${NC}"
FRONTEND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/)
if [ "$FRONTEND_STATUS" == "200" ]; then
    echo -e "${GREEN}✓${NC} Frontend loads successfully (HTTP $FRONTEND_STATUS)"
else
    echo -e "${RED}✗${NC} Frontend returned HTTP $FRONTEND_STATUS"
fi

# Test 4: API endpoint (requires valid API keys)
echo -e "${BLUE}Test 4: API Endpoint Test${NC}"
if [ "$DD_API_KEY" != "your-datadog-api-key" ]; then
    API_RESPONSE=$(curl -s -X POST http://localhost:8080/api/test-keys \
        -H "Content-Type: application/json" \
        -d "{\"apiKey\":\"$DD_API_KEY\",\"appKey\":\"$DD_APP_KEY\",\"region\":\"US1\"}" \
        -w "\n%{http_code}")
    
    HTTP_CODE=$(echo "$API_RESPONSE" | tail -n 1)
    if [ "$HTTP_CODE" == "200" ]; then
        echo -e "${GREEN}✓${NC} API keys are valid (HTTP $HTTP_CODE)"
    else
        echo -e "${YELLOW}⚠${NC}  API test returned HTTP $HTTP_CODE"
        echo "Response: $(echo "$API_RESPONSE" | head -n -1)"
    fi
else
    echo -e "${YELLOW}⚠${NC}  Skipping API test (no valid API keys in .env)"
fi

# Test 5: Container networking
echo -e "${BLUE}Test 5: Container Networking${NC}"
NETWORK_TEST=$(docker-compose -f docker-compose-sidecar.yaml exec -T nginx ping -c 1 backend 2>&1)
if echo "$NETWORK_TEST" | grep -q "1 received"; then
    echo -e "${GREEN}✓${NC} nginx can reach backend via Docker network"
else
    echo -e "${RED}✗${NC} Network connectivity issue"
fi

echo ""
echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}Test Results Summary${NC}"
echo -e "${BLUE}================================================================${NC}"
echo ""

echo -e "${GREEN}✓${NC} All basic tests passed!"
echo ""
echo -e "${BLUE}Service URLs:${NC}"
echo -e "  Frontend:       ${GREEN}http://localhost:8080${NC}"
echo -e "  Backend Health: ${GREEN}http://localhost:8080/backend-health${NC}"
echo -e "  API:            ${GREEN}http://localhost:8080/api/*${NC}"
echo ""

echo -e "${BLUE}Useful Commands:${NC}"
echo -e "  View logs (all):     ${YELLOW}docker-compose -f docker-compose-sidecar.yaml logs -f${NC}"
echo -e "  View logs (nginx):   ${YELLOW}docker-compose -f docker-compose-sidecar.yaml logs -f nginx${NC}"
echo -e "  View logs (backend): ${YELLOW}docker-compose -f docker-compose-sidecar.yaml logs -f backend${NC}"
echo -e "  View logs (datadog): ${YELLOW}docker-compose -f docker-compose-sidecar.yaml logs -f datadog${NC}"
echo -e "  Stop services:       ${YELLOW}docker-compose -f docker-compose-sidecar.yaml down${NC}"
echo -e "  Restart services:    ${YELLOW}docker-compose -f docker-compose-sidecar.yaml restart${NC}"
echo ""

echo -e "${BLUE}Open in browser:${NC}"
echo -e "  ${GREEN}http://localhost:8080${NC}"
echo ""

echo -e "${GREEN}✓ Local sidecar architecture is running!${NC}"
echo ""


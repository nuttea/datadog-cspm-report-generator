#!/bin/bash

# Test script for IAP user tracking
# This script tests the /api/user endpoint with mock IAP headers

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo "========================================="
echo "Testing IAP User Tracking"
echo "========================================="
echo ""

# Backend URL (default to localhost)
BACKEND_URL="${BACKEND_URL:-http://localhost:3002}"

echo "Testing backend at: $BACKEND_URL"
echo ""

# Test 1: No IAP headers (unauthenticated)
echo -e "${BLUE}Test 1: No IAP headers (unauthenticated)${NC}"
echo "-------------------------------------------"
echo "Request: GET /api/user (no headers)"
echo ""

RESPONSE=$(curl -s "$BACKEND_URL/api/user")
echo "Response:"
echo "$RESPONSE" | jq '.'

AUTHENTICATED=$(echo "$RESPONSE" | jq -r '.authenticated')
if [ "$AUTHENTICATED" = "false" ]; then
  echo -e "${GREEN}✅ PASS: Correctly returns unauthenticated${NC}"
else
  echo -e "${RED}❌ FAIL: Expected authenticated=false${NC}"
fi
echo ""
echo ""

# Test 2: With IAP headers (authenticated)
echo -e "${BLUE}Test 2: With IAP headers (authenticated)${NC}"
echo "-------------------------------------------"
echo "Request: GET /api/user"
echo "Headers:"
echo "  X-Goog-Authenticated-User-Email: accounts.google.com:john.doe@example.com"
echo "  X-Goog-Authenticated-User-ID: accounts.google.com:12345"
echo ""

RESPONSE=$(curl -s "$BACKEND_URL/api/user" \
  -H "X-Goog-Authenticated-User-Email: accounts.google.com:john.doe@example.com" \
  -H "X-Goog-Authenticated-User-ID: accounts.google.com:12345")

echo "Response:"
echo "$RESPONSE" | jq '.'

AUTHENTICATED=$(echo "$RESPONSE" | jq -r '.authenticated')
USER_EMAIL=$(echo "$RESPONSE" | jq -r '.user.email')
USER_ID=$(echo "$RESPONSE" | jq -r '.user.id')
USER_NAME=$(echo "$RESPONSE" | jq -r '.user.name')

if [ "$AUTHENTICATED" = "true" ] && \
   [ "$USER_EMAIL" = "john.doe@example.com" ] && \
   [ "$USER_ID" = "12345" ] && \
   [ "$USER_NAME" = "John Doe" ]; then
  echo -e "${GREEN}✅ PASS: Correctly parsed IAP headers${NC}"
else
  echo -e "${RED}❌ FAIL: Unexpected response${NC}"
  echo "  Expected: authenticated=true, email=john.doe@example.com, id=12345, name=John Doe"
  echo "  Got: authenticated=$AUTHENTICATED, email=$USER_EMAIL, id=$USER_ID, name=$USER_NAME"
fi
echo ""
echo ""

# Test 3: Different email formats
echo -e "${BLUE}Test 3: Different email formats${NC}"
echo "-------------------------------------------"

# Test 3a: Email with underscores
echo "Test 3a: john_doe@example.com → Expected name: John Doe"
RESPONSE=$(curl -s "$BACKEND_URL/api/user" \
  -H "X-Goog-Authenticated-User-Email: accounts.google.com:john_doe@example.com" \
  -H "X-Goog-Authenticated-User-ID: accounts.google.com:123")

USER_NAME=$(echo "$RESPONSE" | jq -r '.user.name')
if [ "$USER_NAME" = "John Doe" ]; then
  echo -e "${GREEN}✅ PASS: Correctly formatted name from underscore email${NC}"
else
  echo -e "${YELLOW}⚠️  WARN: Got name: $USER_NAME (expected: John Doe)${NC}"
fi

# Test 3b: Email with hyphens
echo "Test 3b: john-doe@example.com → Expected name: John Doe"
RESPONSE=$(curl -s "$BACKEND_URL/api/user" \
  -H "X-Goog-Authenticated-User-Email: accounts.google.com:john-doe@example.com" \
  -H "X-Goog-Authenticated-User-ID: accounts.google.com:124")

USER_NAME=$(echo "$RESPONSE" | jq -r '.user.name')
if [ "$USER_NAME" = "John Doe" ]; then
  echo -e "${GREEN}✅ PASS: Correctly formatted name from hyphen email${NC}"
else
  echo -e "${YELLOW}⚠️  WARN: Got name: $USER_NAME (expected: John Doe)${NC}"
fi

# Test 3c: Email without separators
echo "Test 3c: johndoe@example.com → Expected name: Johndoe"
RESPONSE=$(curl -s "$BACKEND_URL/api/user" \
  -H "X-Goog-Authenticated-User-Email: accounts.google.com:johndoe@example.com" \
  -H "X-Goog-Authenticated-User-ID: accounts.google.com:125")

USER_NAME=$(echo "$RESPONSE" | jq -r '.user.name')
if [ "$USER_NAME" = "Johndoe" ]; then
  echo -e "${GREEN}✅ PASS: Correctly formatted name from simple email${NC}"
else
  echo -e "${YELLOW}⚠️  WARN: Got name: $USER_NAME (expected: Johndoe)${NC}"
fi
echo ""
echo ""

# Test 4: Only email header (no user ID)
echo -e "${BLUE}Test 4: Only email header (no user ID)${NC}"
echo "-------------------------------------------"

RESPONSE=$(curl -s "$BACKEND_URL/api/user" \
  -H "X-Goog-Authenticated-User-Email: accounts.google.com:alice@example.com")

AUTHENTICATED=$(echo "$RESPONSE" | jq -r '.authenticated')
USER_EMAIL=$(echo "$RESPONSE" | jq -r '.user.email')
USER_ID=$(echo "$RESPONSE" | jq -r '.user.id')

if [ "$AUTHENTICATED" = "true" ] && [ "$USER_EMAIL" = "alice@example.com" ] && [ "$USER_ID" = "null" ]; then
  echo -e "${GREEN}✅ PASS: Works with only email header${NC}"
else
  echo -e "${RED}❌ FAIL: Should work with email header alone${NC}"
fi
echo ""
echo ""

# Test 5: Only user ID header (no email)
echo -e "${BLUE}Test 5: Only user ID header (no email)${NC}"
echo "-------------------------------------------"

RESPONSE=$(curl -s "$BACKEND_URL/api/user" \
  -H "X-Goog-Authenticated-User-ID: accounts.google.com:99999")

AUTHENTICATED=$(echo "$RESPONSE" | jq -r '.authenticated')
USER_ID=$(echo "$RESPONSE" | jq -r '.user.id')
USER_EMAIL=$(echo "$RESPONSE" | jq -r '.user.email')

if [ "$AUTHENTICATED" = "true" ] && [ "$USER_ID" = "99999" ] && [ "$USER_EMAIL" = "null" ]; then
  echo -e "${GREEN}✅ PASS: Works with only user ID header${NC}"
else
  echo -e "${RED}❌ FAIL: Should work with user ID header alone${NC}"
fi
echo ""
echo ""

# Summary
echo "========================================="
echo "Test Summary"
echo "========================================="
echo ""
echo -e "${GREEN}All tests completed!${NC}"
echo ""
echo "To test against production:"
echo "  BACKEND_URL=https://your-app.run.app $0"
echo ""
echo "Note: Production tests will only work if you're authenticated with IAP"
echo ""



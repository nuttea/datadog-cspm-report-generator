#!/bin/bash

echo "🔍 Verifying Datadog Credentials"
echo "=================================="
echo ""

# Load .env file
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
else
    echo "❌ .env file not found!"
    exit 1
fi

# Check if credentials are set
if [ -z "$DD_API_KEY" ] || [ -z "$DD_APP_KEY" ]; then
    echo "❌ Credentials not found in .env"
    echo "Please add DD_API_KEY and DD_APP_KEY to your .env file"
    exit 1
fi

echo "API Key: ${DD_API_KEY:0:8}..."
echo "APP Key: ${DD_APP_KEY:0:8}..."
echo ""

# Test the API
echo "Testing Datadog API..."
response=$(curl -s -w "\n%{http_code}" "https://api.datadoghq.com/api/v2/posture_management/findings?page[limit]=1" \
  -H "DD-API-KEY: $DD_API_KEY" \
  -H "DD-APPLICATION-KEY: $DD_APP_KEY" 2>&1)

http_code=$(echo "$response" | tail -n1)

if [ "$http_code" = "200" ]; then
    echo "✅ SUCCESS! Your credentials are valid!"
    echo ""
    echo "You can now:"
    echo "1. Restart your dev server: npm run dev"
    echo "2. Open http://localhost:3000"
    echo "3. Click 'Fetch Findings for Preview'"
    echo ""
elif [ "$http_code" = "401" ]; then
    echo "❌ AUTHENTICATION FAILED (401)"
    echo ""
    echo "Your credentials are invalid. Please:"
    echo "1. Go to: https://app.datadoghq.com/organization-settings/api-keys"
    echo "2. Create a NEW API key"
    echo "3. Go to: https://app.datadoghq.com/organization-settings/application-keys"
    echo "4. Create a NEW Application key with scopes:"
    echo "   - security_monitoring_findings_read"
    echo "   - security_monitoring_rules_read"
    echo "5. Update your .env file with the new keys"
    echo ""
    echo "See FIX_401_ERROR.md for detailed instructions"
elif [ "$http_code" = "403" ]; then
    echo "❌ PERMISSION DENIED (403)"
    echo ""
    echo "Your Application Key is missing required permissions:"
    echo "- security_monitoring_findings_read"
    echo "- security_monitoring_rules_read"
    echo ""
    echo "Add these scopes to your Application Key"
else
    echo "❌ UNEXPECTED ERROR (HTTP $http_code)"
    echo ""
    echo "Response:"
    echo "$response" | head -n -1
    echo ""
    echo "Possible issues:"
    echo "- Wrong Datadog region"
    echo "- Network connectivity"
    echo "- CSM Pro not enabled"
fi


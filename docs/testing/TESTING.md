# Testing Guide for Datadog CSPM Report Generator

## Prerequisites

Before testing, ensure you have:

1. **Node.js** installed (version 16 or higher)
2. **Datadog Account** with CSM Pro enabled
3. **API Credentials** with proper permissions:
   - DD_API_KEY
   - DD_APP_KEY
   - GEMINI_API_KEY (for AI report formatting)

## Required Datadog Permissions

Your API and Application keys must have the following scopes:

- `security_monitoring_findings_read` - To read CSPM/KSPM findings
- `security_monitoring_rules_read` - To read rule details and remediation steps

### How to Create API Keys

1. Go to **Organization Settings > API Keys**
2. Create a new API key with a descriptive name
3. Go to **Organization Settings > Application Keys**
4. Create an application key with the required scopes above

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root:

```bash
# Datadog API Keys
DD_API_KEY=your_datadog_api_key_here
DD_APP_KEY=your_datadog_app_key_here

# Google Gemini API Key (for AI report generation)
GEMINI_API_KEY=your_gemini_api_key_here
```

**Important**: Never commit the `.env` file to version control!

## Testing Methods

### Method 1: API Test Script (Recommended First)

Run the automated API test script to verify your credentials and API access:

```bash
npm run test:api
```

**What it tests**:
- ✅ Connection to Datadog API
- ✅ Authentication with your credentials
- ✅ Findings API endpoint (`/api/v2/posture_management/findings`)
- ✅ Rules API endpoint (`/api/v2/posture_management/rules/{rule_id}`)
- ✅ Rate limiting and retry logic
- ✅ Error handling

**Expected Output**:
```
🔍 Datadog CSPM API Test
════════════════════════════════════════════════════════════
Region: us1 (api.datadoghq.com)
API Key: 08553611...
APP Key: 0da92523...
════════════════════════════════════════════════════════════

📋 Test 1: Fetching Posture Management Findings
------------------------------------------------------------
Status: 200 ✅
Total findings available: 1234
Findings retrieved: 5

Sample Finding:
  ID: abc123
  Rule: S3 Bucket Should Have Encryption Enabled
  Resource: my-bucket
  Resource Type: aws_s3_bucket
  Status: open
  Evaluation: fail

📚 Test 2: Fetching Rule Details
------------------------------------------------------------
Rule ID: rule-abc-123
Status: 200 ✅
Rule Details:
  Name: S3 Bucket Should Have Encryption Enabled
  Description: Checks if S3 buckets have encryption enabled...
  Has Remediation: ✅ Yes
  Remediation Length: 456 characters

🔄 Test 3: Fetching Multiple Rules
------------------------------------------------------------
Testing 5 unique rules
✅ ✅ ✅ ✅ ✅

Results: 5 succeeded, 0 failed
Success rate: 100%

════════════════════════════════════════════════════════════
✅ All Tests Completed Successfully!
════════════════════════════════════════════════════════════
```

### Method 2: Web Application Testing

Start the development server:

```bash
npm run dev
```

The application will be available at: **http://localhost:3000**

#### Testing Workflow:

1. **Check Pre-filled Credentials**
   - If `.env` is configured, credentials will be pre-filled
   - Otherwise, manually enter DD_API_KEY and DD_APP_KEY

2. **Select Region**
   - Choose your Datadog region (US1, US3, US5, EU1, AP1, GOV)
   - Default is US1

3. **Fetch Preview**
   - Click "Fetch Findings for Preview"
   - Should display first 5 findings
   - Shows total count of findings available

4. **Generate Full Report**
   - Click "Generate Full Report for X Findings"
   - Fetches up to 1000 findings
   - Retrieves rule details for each unique rule
   - Uses Gemini AI to format report

5. **Download PDF**
   - After report generation, click "Download Report as PDF"
   - Saves as `datadog_cspm_enriched_report.pdf`

## Troubleshooting

### Issue: "Authentication error: Invalid API or APP key"

**Solutions**:
- Verify your keys are correct
- Check if keys have the required permissions
- Ensure you're using the correct region
- Try regenerating the keys

### Issue: "No findings were found"

**Possible Causes**:
- CSPM/KSPM is not enabled in your Datadog account
- No resources are being monitored
- All resources are compliant (good news!)
- Wrong region selected

**Solutions**:
- Enable Cloud Security Management in Datadog
- Configure AWS/Azure/GCP integrations
- Add Kubernetes clusters for KSPM

### Issue: "Failed to fetch details for rule"

**Possible Causes**:
- Rate limiting from Datadog API
- Network connectivity issues
- Rule was deleted or is no longer accessible

**Solutions**:
- The app has retry logic that should handle this
- Check browser console for detailed errors
- Try reducing the number of findings

### Issue: "CORS errors" in browser console

**Explanation**:
The app uses `https://corsproxy.io/` as a CORS proxy because browsers block direct Datadog API calls.

**Solutions**:
- This is normal and expected
- For production use, implement a backend service
- Or use Datadog's official client libraries

### Issue: Gemini AI formatting fails

**Solutions**:
- Verify GEMINI_API_KEY is set correctly
- Check Gemini API quota/limits
- The raw findings data is still available even if AI formatting fails

## API Endpoints Reference

### Findings API
```
GET https://api.datadoghq.com/api/v2/posture_management/findings
Headers:
  DD-API-KEY: <your-api-key>
  DD-APPLICATION-KEY: <your-app-key>
Query Parameters:
  page[limit]: 5-1000 (default: 100)
```

### Rules API
```
GET https://api.datadoghq.com/api/v2/posture_management/rules/{rule_id}
Headers:
  DD-API-KEY: <your-api-key>
  DD-APPLICATION-KEY: <your-app-key>
```

## Testing with Different Regions

To test different regions, set in `.env`:

```bash
DD_REGION=us1  # or us3, us5, eu1, ap1, gov
```

Or select the region in the web UI dropdown.

## Performance Considerations

- **Preview**: Fetches 5 findings - should be instant
- **Full Report**: Fetches up to 1000 findings + rule details
  - Time: ~30-60 seconds depending on number of unique rules
  - Each rule detail is fetched sequentially to avoid rate limiting
- **AI Formatting**: ~5-10 seconds with Gemini API
- **PDF Generation**: ~1-2 seconds

## Security Best Practices

1. ✅ Never commit `.env` file
2. ✅ Use read-only API keys
3. ✅ Rotate keys regularly
4. ✅ Use environment-specific keys (dev/staging/prod)
5. ✅ For production, use a backend service instead of CORS proxy
6. ✅ Implement proper authentication and authorization

## What Gets Tested

### CSPM Coverage
- ✅ AWS misconfigurations
- ✅ Azure misconfigurations
- ✅ GCP misconfigurations
- ✅ Multi-cloud compliance

### KSPM Coverage
- ✅ Kubernetes cluster misconfigurations
- ✅ Pod security issues
- ✅ RBAC problems
- ✅ Network policy violations

### Compliance Frameworks
- ✅ CIS Benchmarks
- ✅ PCI DSS
- ✅ HIPAA
- ✅ SOC 2
- ✅ ISO 27001
- ✅ GDPR
- ✅ Custom compliance rules

## Expected Finding Types

The report will include findings such as:

- S3 buckets without encryption
- Publicly accessible resources
- Overly permissive IAM policies
- Unencrypted databases
- Missing security groups
- Kubernetes pods running as root
- Missing network policies
- Expired SSL certificates
- And many more...

## Validation Checklist

Before considering testing complete, verify:

- [ ] API test script runs successfully
- [ ] Web application starts without errors
- [ ] Preview fetches and displays findings
- [ ] Full report generates successfully
- [ ] PDF downloads correctly
- [ ] Report contains meaningful remediation steps
- [ ] All findings are categorized correctly
- [ ] Compliance frameworks are identified

## Support

If you encounter issues:

1. Check browser console for detailed errors
2. Review Datadog API documentation
3. Verify CSM Pro is enabled in your Datadog account
4. Check API key permissions
5. Try the API test script first before using the web UI

## Additional Resources

- [Datadog CSM Documentation](https://docs.datadoghq.com/security/cspm/)
- [Datadog API Reference](https://docs.datadoghq.com/api/latest/)
- [CSPM Best Practices](https://docs.datadoghq.com/security/cspm/best_practices/)
- [KSPM Setup Guide](https://docs.datadoghq.com/security/cloud_security_management/misconfigurations/kspm/)


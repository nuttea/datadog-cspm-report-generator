# Datadog API Reference for CSPM Report Generator

## Overview
This application uses Datadog's **Posture Management APIs** to fetch CSPM (Cloud Security Posture Management) and KSPM (Kubernetes Security Posture Management) findings.

## API Endpoints Used

### 1. List Posture Management Findings
**Endpoint**: `GET /api/v2/posture_management/findings`

**Purpose**: Retrieves security findings including:
- Cloud misconfigurations (CSPM)
- Kubernetes misconfigurations (KSPM)
- Identity risks
- Compliance violations

**Query Parameters**:
- `page[limit]`: Number of findings to return (default: 100, max: 1000)
- `page[cursor]`: Cursor for pagination
- `filter[evaluation]`: Filter by evaluation status (pass/fail)
- `filter[status]`: Filter by status (open/closed)
- `filter[resource_type]`: Filter by resource type
- `filter[severity]`: Filter by severity (critical/high/medium/low/info)

**Response Structure**:
```json
{
  "data": [
    {
      "id": "finding-id",
      "type": "finding",
      "attributes": {
        "evaluation": "fail",
        "evaluation_changed_at": "2024-01-01T00:00:00Z",
        "resource": "resource-identifier",
        "resource_type": "aws_s3_bucket",
        "resource_tags": ["env:prod"],
        "rule": {
          "id": "rule-id",
          "name": "Rule Name",
          "agent_rule_id": "agent-rule-id",
          "is_default": true,
          "is_enabled": true,
          "compliance_info": []
        },
        "status": "open",
        "tags": ["tag1:value1"],
        "message": "Finding description"
      }
    }
  ],
  "meta": {
    "page": {
      "total_filtered_count": 100
    }
  }
}
```

**Reference**: https://docs.datadoghq.com/api/latest/security-monitoring/#list-findings

### 2. Get Posture Management Rule Details
**Endpoint**: `GET /api/v2/posture_management/rules/{rule_id}`

**Purpose**: Retrieves detailed information about a specific security rule including:
- Full description
- Remediation steps (markdown format)
- Rule configuration
- Compliance frameworks

**Response Structure**:
```json
{
  "data": {
    "id": "rule-id",
    "type": "rule",
    "attributes": {
      "name": "Rule Name",
      "description": "Detailed rule description",
      "message": "Short message",
      "remediation": {
        "markdown": "# Remediation Steps\n\n1. Step one\n2. Step two"
      },
      "compliance_info": []
    }
  }
}
```

**Reference**: https://docs.datadoghq.com/api/latest/security-monitoring/#get-a-rule-details

## Authentication

Both APIs require:
- **DD-API-KEY**: Your Datadog API key
- **DD-APPLICATION-KEY**: Your Datadog application key

These are passed as HTTP headers:
```
DD-API-KEY: <your-api-key>
DD-APPLICATION-KEY: <your-app-key>
```

## Required Permissions

The API and Application keys must have:
- `security_monitoring_findings_read` - To read findings
- `security_monitoring_rules_read` - To read rule details

## Supported Regions

The application supports all Datadog regions:
- **US1**: https://api.datadoghq.com
- **US3**: https://api.us3.datadoghq.com
- **US5**: https://api.us5.datadoghq.com
- **EU1**: https://api.datadoghq.eu
- **AP1**: https://api.ap1.datadoghq.com
- **GOV**: https://api.ddog-gov.com

## Rate Limits

Datadog API rate limits apply:
- Findings API: Standard rate limits per organization
- Rules API: Lower rate limits (the app implements retry logic with exponential backoff)

## Error Handling

The application handles:
- **403 Forbidden**: Invalid API/APP keys or insufficient permissions
- **429 Too Many Requests**: Rate limiting (automatic retry with backoff)
- **5xx Server Errors**: Automatic retry up to 3 attempts

## CORS Proxy

The application uses `https://corsproxy.io/` as a CORS proxy since browser-based applications cannot directly call Datadog APIs due to CORS restrictions. In production, you should:
1. Use a backend service to make API calls
2. Or use Datadog's JavaScript client libraries with proper authentication

## Finding Types Covered

This API covers all Posture Management findings:

### CSPM (Cloud Security Posture Management)
- AWS misconfigurations
- Azure misconfigurations
- GCP misconfigurations
- Multi-cloud compliance

### KSPM (Kubernetes Security Posture Management)
- Kubernetes cluster misconfigurations
- Pod security issues
- RBAC misconfigurations
- Network policy issues

### Compliance Frameworks
- CIS Benchmarks
- PCI DSS
- HIPAA
- SOC 2
- ISO 27001
- GDPR
- And more...

## API Workflow in Application

1. **Preview Phase**:
   - Fetch 5 findings: `GET /api/v2/posture_management/findings?page[limit]=5`
   - Display preview to user

2. **Full Report Phase**:
   - Fetch up to 1000 findings: `GET /api/v2/posture_management/findings?page[limit]=1000`
   - Extract unique rule IDs from findings
   - For each rule ID, fetch details: `GET /api/v2/posture_management/rules/{rule_id}`
   - Combine findings with rule details
   - Send to Gemini AI for formatting
   - Generate PDF report

## Notes

- The application caps at 1000 findings for performance reasons
- Rule details are fetched sequentially to avoid overwhelming the API
- Retry logic with exponential backoff is implemented for resilience
- All API calls go through a CORS proxy for browser compatibility

